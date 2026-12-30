import { validCards } from "./data/tasks.js";

export const SHARED_KEY = "sylwester.shared.v1";
const RETRY_MS = 5000;
const CODE = /^[A-Za-z0-9_-]{20,64}$/;

export function codeFromHash(hash) {
  const code = new URLSearchParams(hash.replace(/^#/, "")).get("ekipa");
  return code && CODE.test(code) ? code : null;
}
export function newCode() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

const fields = ({ text, category, source, enabled, needsReview }) => ({ text, category, source, enabled, needsReview });
const same = (a, b) => JSON.stringify(fields(a)) === JSON.stringify(fields(b));

// Każda karta jest osobnym wpisem w bazie, więc równoczesne zmiany różnych kart się nie nadpisują.
// Niewysłane zmiany czekają w `pending` (karta albo null dla usunięcia), także po odświeżeniu strony.
export function createSync({
  url, getStore = () => window.localStorage, request = (...args) => fetch(...args),
  Source = globalThis.EventSource, onChange = () => {}, onReject = () => {}, now = Date.now,
}) {
  const base = url.replace(/\/+$/, "");
  let code = null;
  let state = null;
  let pending = new Map();
  let status = "off";
  let source = null;
  let session = 0;
  let sending = false;
  let touched = new Set();
  let touchedAll = false;
  let flushTimer;
  let connectTimer;

  const endpoint = (path = "") => `${base}/decks/${code}${path}.json`;
  function readCache() {
    try {
      const value = JSON.parse(getStore().getItem(SHARED_KEY));
      return value?.version === 1 && CODE.test(value.code) && Array.isArray(value.pending) ? value : null;
    } catch { return null; }
  }
  function writeCache() {
    try { getStore().setItem(SHARED_KEY, JSON.stringify({ version: 1, code, state, pending: [...pending] })); }
    catch { /* Brak pamięci lokalnej nie blokuje synchronizacji. */ }
  }
  function changed() {
    writeCache();
    onChange();
  }
  function merged() {
    const all = new Map(Object.entries(state?.cards || {}));
    for (const [id, card] of pending) {
      if (card) all.set(id, card);
      else all.delete(id);
    }
    return all;
  }
  function cards() {
    return [...merged()]
      .filter(([id, card]) => card && validCards([{ id, ...fields(card) }]))
      .sort(([idA, a], [idB, b]) => (a.order || 0) - (b.order || 0) || (idA < idB ? -1 : 1))
      .slice(0, 5000)
      .map(([id, card]) => ({ id, ...fields(card) }));
  }

  function setPath(path, value) {
    const parts = path.split("/").filter(Boolean);
    if (parts[0] === "cards" && parts[1]) touched.add(parts[1]);
    else touchedAll = true;
    if (!parts.length) { state = value; return; }
    if (!state || typeof state !== "object") state = {};
    let node = state;
    for (const part of parts.slice(0, -1)) {
      if (!node[part] || typeof node[part] !== "object") node[part] = {};
      node = node[part];
    }
    if (value === null) delete node[parts.at(-1)];
    else node[parts.at(-1)] = value;
  }
  function connect() {
    clearTimeout(connectTimer);
    source?.close();
    const current = new Source(endpoint());
    source = current;
    const receive = patch => event => {
      if (source !== current) return;
      const { path, data } = JSON.parse(event.data);
      if (patch) Object.entries(data || {}).forEach(([key, value]) => setPath(`${path}/${key}`, value));
      else setPath(path, data);
      status = state?.createdAt ? "online" : "missing";
      changed();
      flush();
    };
    current.addEventListener("put", receive(false));
    current.addEventListener("patch", receive(true));
    current.addEventListener("cancel", () => {
      if (source !== current) return;
      current.close();
      status = "denied";
      onChange();
    });
    current.onerror = () => {
      if (source !== current) return;
      status = "offline";
      onChange();
      // Po błędzie HTTP przeglądarka nie wznawia połączenia sama.
      if (current.readyState === 2) {
        clearTimeout(connectTimer);
        connectTimer = setTimeout(connect, RETRY_MS);
      }
    };
  }
  async function flush() {
    clearTimeout(flushTimer);
    if (sending || !code || !pending.size || status === "loading") return;
    const mine = session;
    const batch = new Map(pending);
    sending = true;
    touched = new Set();
    touchedAll = false;
    let retry = false;
    try {
      const response = await request(`${endpoint("/cards")}?print=silent`, {
        method: "PATCH", body: JSON.stringify(Object.fromEntries(batch)),
      });
      if (mine !== session) return;
      const rejected = response.status >= 400 && response.status < 500 && ![408, 429].includes(response.status);
      if (!response.ok && !rejected) throw new Error(`HTTP ${response.status}`);
      for (const [id, card] of batch) {
        // Strumień mógł już przynieść nowszą wersję karty niż ta, którą wysłaliśmy.
        if (response.ok && !touchedAll && !touched.has(id)) setPath(`cards/${id}`, card);
        if (pending.get(id) === card) pending.delete(id);
      }
      if (rejected) onReject();
      changed();
    } catch {
      retry = true;
    } finally {
      if (mine === session) {
        sending = false;
        if (retry) flushTimer = setTimeout(flush, RETRY_MS);
        else if (pending.size) flush();
      }
    }
  }

  function stop() {
    session++;
    sending = false;
    source?.close();
    source = null;
    clearTimeout(flushTimer);
    clearTimeout(connectTimer);
  }
  function join(nextCode) {
    stop();
    const cache = readCache();
    const known = cache?.code === nextCode;
    code = nextCode;
    state = known ? cache.state : null;
    pending = new Map(known ? cache.pending : []);
    status = "loading";
    writeCache();
    connect();
  }
  async function create(initial) {
    const nextCode = newCode();
    const next = {
      createdAt: now(),
      cards: Object.fromEntries(initial.map((card, order) => [card.id, { ...fields(card), order }])),
    };
    const response = await request(`${base}/decks/${nextCode}.json?print=silent`, { method: "PUT", body: JSON.stringify(next) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    join(nextCode);
    state = next;
    changed();
    return nextCode;
  }
  function save(next) {
    const before = merged();
    const kept = new Set(next.map(card => card.id));
    next.forEach((card, index) => {
      const old = before.get(card.id);
      if (!old || !same(old, card)) pending.set(card.id, { ...fields(card), order: old?.order ?? now() + index });
    });
    for (const id of before.keys()) if (!kept.has(id)) pending.set(id, null);
    changed();
    flush();
  }
  function leave() {
    stop();
    code = null;
    state = null;
    pending = new Map();
    status = "off";
    try { getStore().removeItem(SHARED_KEY); } catch { /* Brak dostępu do pamięci. */ }
    onChange();
  }
  return {
    join, create, save, leave, cards, flush,
    savedCode: () => readCache()?.code ?? null,
    get code() { return code; },
    get status() { return status; },
    get waiting() { return pending.size; },
  };
}
