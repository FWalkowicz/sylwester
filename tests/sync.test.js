import { createSync, codeFromHash, newCode, SHARED_KEY } from "../src/sync.js";
import { DEFAULT_TASKS } from "../src/data/tasks.js";
import { test, assert } from "./game.test.js";

const CODE = "a".repeat(32);
const card = (id, text = id) => ({ id, text, category: "Toast", source: "Własne", enabled: true, needsReview: false });
const remote = (...cards) => ({ createdAt: 1, cards: Object.fromEntries(cards.map((item, order) => {
  const { id, ...rest } = item;
  return [id, { ...rest, order }];
})) });

function setup(data = new Map()) {
  const calls = [];
  const sources = [];
  class Source extends EventTarget {
    constructor(url) { super(); this.url = url; this.readyState = 1; sources.push(this); }
    close() { this.readyState = 2; }
    send(type, path, value) {
      const event = new Event(type);
      event.data = JSON.stringify({ path, data: value });
      this.dispatchEvent(event);
    }
  }
  const store = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  const sync = createSync({
    url: "https://baza.test/", getStore: () => store, Source, now: () => 1000,
    // Odpowiedź nigdy nie nadchodzi: sprawdzamy stan zmian oczekujących.
    request: (url, options) => { calls.push({ url, ...options }); return new Promise(() => {}); },
  });
  return { sync, calls, sources, data };
}
const ids = sync => sync.cards().map(item => item.id).join();

test("Wspólna talia: kod z linku", () => {
  assert(codeFromHash(`#ekipa=${CODE}`) === CODE);
  assert(codeFromHash("#main") === null && codeFromHash("#ekipa=krótki") === null && codeFromHash("") === null);
  assert(codeFromHash("#ekipa=../../aaaaaaaaaaaaaaaaaaaaaa") === null);
  assert(codeFromHash(`#ekipa=${newCode()}`) !== null && newCode() !== newCode());
});
test("Wspólna talia: odbiór dodania, edycji i usunięcia", () => {
  const { sync, sources } = setup();
  sync.join(CODE);
  assert(sync.status === "loading" && sources[0].url === `https://baza.test/decks/${CODE}.json`);
  sources[0].send("put", "/", remote(card("x"), card("y")));
  assert(sync.status === "online" && ids(sync) === "x,y");
  sources[0].send("patch", "/cards", { z: { ...card("z"), order: 5 }, x: null });
  assert(ids(sync) === "y,z");
  sources[0].send("put", "/cards/y/text", "Nowa treść");
  assert(sync.cards()[0].text === "Nowa treść");
});
test("Wspólna talia: wysyłane są tylko zmienione karty", () => {
  const { sync, sources, calls } = setup();
  sync.join(CODE);
  sources[0].send("put", "/", remote(card("x"), card("y"), card("z")));
  sync.save([card("x"), card("y", "Zmiana"), card("nowa")]);
  assert(calls.length === 1 && calls[0].method === "PATCH" && calls[0].url.includes(`/decks/${CODE}/cards.json`));
  const body = JSON.parse(calls[0].body);
  assert(Object.keys(body).sort().join() === "nowa,y,z");
  assert(body.z === null && body.y.text === "Zmiana" && body.y.order === 1 && body.nowa.order === 1002);
});
test("Wspólna talia: cudza zmiana nie kasuje niewysłanej własnej", () => {
  const { sync, sources } = setup();
  sync.join(CODE);
  sources[0].send("put", "/", remote(card("x"), card("y")));
  sync.save([card("x", "Moja"), card("y")]);
  sources[0].send("put", "/", remote(card("x"), card("y", "Cudza")));
  assert(sync.cards().map(item => item.text).join() === "Moja,Cudza" && sync.waiting === 1);
});
test("Wspólna talia: niewysłane zmiany przeżywają odświeżenie", () => {
  const first = setup();
  first.sync.join(CODE);
  first.sources[0].send("put", "/", remote(card("x")));
  first.sync.save([card("x"), card("nowa")]);
  const second = setup(first.data);
  assert(second.sync.savedCode() === CODE);
  second.sync.join(CODE);
  assert(ids(second.sync) === "x,nowa" && second.sync.waiting === 1 && second.calls.length === 0);
  second.sources[0].send("put", "/", remote(card("x")));
  assert(second.calls.length === 1);
  second.sync.leave();
  assert(!second.data.has(SHARED_KEY) && second.sync.code === null);
});
test("Wspólna talia: nieistniejący link, pusta talia i niepoprawne karty", () => {
  const { sync, sources } = setup();
  sync.join(CODE);
  sources[0].send("put", "/", null);
  assert(sync.status === "missing" && sync.cards().length === 0);
  sources[0].send("put", "/", { createdAt: 1 });
  assert(sync.status === "online" && sync.cards().length === 0);
  sources[0].send("put", "/", { createdAt: 1, cards: { zła: { text: 5 }, x: { ...card("x"), order: 0 } } });
  assert(ids(sync) === "x");
});
test("Wspólna talia: startowe karty zachowują kolejność", () => {
  const { sync, sources } = setup();
  sync.join(CODE);
  sources[0].send("put", "/", remote(...DEFAULT_TASKS));
  assert(JSON.stringify(sync.cards()) === JSON.stringify(DEFAULT_TASKS.map(({ id, text, category, source, enabled, needsReview }) =>
    ({ id, text, category, source, enabled, needsReview }))));
});
