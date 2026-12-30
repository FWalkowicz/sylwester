import { DEFAULT_TASKS } from "./data/tasks.js";
import { BOARD } from "./board.js";
import { createGame, rollGame, advanceTurn, updatePlayers, validatePlayerCount } from "./game.js";
import { createStorage, KEYS } from "./storage.js";
import { editorView } from "./editor.js";
import { DATABASE_URL } from "./config.js";
import { createSync, codeFromHash } from "./sync.js";
import { shareView } from "./share.js";
import { el, button, withIcon, icon, homeView, setupView, gameView, endView, openModal, rulesModal, playersModal } from "./views.js";

const app = document.querySelector("#app");
const notices = [];
let noticeArea;
function warn(text) {
  if (!notices.includes(text)) notices.push(text);
  drawNotices();
}
function drawNotices() {
  if (!noticeArea) return;
  noticeArea.replaceChildren(...notices.map(text => el("p", "notice", text)));
}
const storage = createStorage(() => window.localStorage, warn);
let cards = storage.load("cards") || structuredClone(DEFAULT_TASKS);
let game = storage.load("game");
let screen = "home";
let busy = false;
let locked = false;
let setupNames;
let view;
let share;
let localStatus;

// Wspólna talia ma osobny zapis. Własne karty z tego urządzenia pozostają nietknięte.
const sync = DATABASE_URL ? createSync({
  url: DATABASE_URL,
  onChange: () => {
    if (sync.code) cards = sync.cards();
    view?.updateCards?.(cards);
    share?.update();
    drawLocalStatus();
  },
  onReject: () => warn("Baza odrzuciła ostatnią zmianę zadań. Przywrócono wspólną wersję."),
}) : null;
const shareLink = () => `${location.origin}${location.pathname}#ekipa=${sync.code}`;
function joinDeck() {
  const code = codeFromHash(location.hash) || sync?.savedCode();
  if (!sync || !code) return;
  sync.join(code);
  history.replaceState(null, "", shareLink());
  cards = sync.cards();
}
async function shareDeck() {
  await sync.create(cards);
  history.replaceState(null, "", shareLink());
  share?.update();
}
function leaveDeck() {
  const unsent = sync.waiting ? ` Niewysłane zmiany (${sync.waiting}) przepadną.` : "";
  confirm("Odłączyć wspólną talię?", `To urządzenie wróci do własnych zadań. Wspólna talia zostanie u osób z linkiem.${unsent}`, () => {
    sync.leave();
    history.replaceState(null, "", location.pathname);
    cards = storage.load("cards") || structuredClone(DEFAULT_TASKS);
    render();
  });
}
function drawLocalStatus() {
  if (!localStatus) return;
  localStatus.textContent = sync?.code ? (sync.status === "online" ? "Wspólna talia" : "Wspólna talia · offline") :
    storage.available ? "Gramy lokalnie" : "Tylko w pamięci";
}

function navigate(next) {
  if (locked) return;
  screen = next;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  document.querySelector("h1")?.focus({ preventScroll: true });
}
function confirm(title, message, accept) {
  let dialog;
  const controls = el("div", "actions");
  controls.append(button("Potwierdź", () => { dialog.close(); accept(); }, "button primary"),
    button("Anuluj", () => dialog.close(), "button subtle"));
  dialog = openModal(title, el("p", "muted", message), controls, () => dialog.close());
}
function start(names, skipConfirmation = false) {
  if (locked) return;
  const next = createGame(names, cards);
  const run = () => {
    if (locked) return;
    game = next;
    busy = false;
    storage.save("game", game);
    navigate("game");
  };
  if (game && game.phase !== "finished" && !skipConfirmation) {
    confirm("Rozpocząć od nowa?", "Bieżąca rozgrywka zostanie zastąpiona. Edytowana talia pozostaje bez zmian.", run);
  } else run();
}
function finishTurn(outcome = "done") {
  if (busy || locked) return;
  document.querySelector("dialog[open]")?.close();
  game = advanceTurn(game, outcome);
  storage.save("game", game);
  render();
  document.querySelector("#turn-action")?.focus();
}
function roll() {
  if (busy || locked || game?.phase !== "awaiting-roll") return;
  busy = true;
  game = rollGame(game);
  storage.save("game", game);
  render();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(() => {
    busy = false;
    if (locked) return;
    render();
    if (game.phase === "awaiting-next") document.querySelector("#turn-action")?.focus();
  }, reduced ? 0 : 650);
}
function taskModal() {
  if (locked || busy || screen !== "game" || game.phase !== "awaiting-task") return;
  const card = game.cardsSnapshot.find(item => item.id === game.pendingCardId);
  const player = game.players[game.currentPlayerIndex];
  const surprise = BOARD[player.position].type === "surprise";
  const content = el("div", "task-modal-body");
  const emblem = el("div", "task-emblem");
  emblem.append(icon(surprise ? "spark" : "card"));
  content.append(emblem, el("p", "eyebrow", `${card.category} · ${player.name}`),
    el("p", "big-task", card.text),
    el("p", "muted small", "Wszystko dobrowolnie. Możesz pominąć bez kary, a toast wznieść bez alkoholu."));
  const controls = el("div", "actions centered");
  controls.append(withIcon("Wykonane", "check", () => finishTurn("done"), "button primary"),
    button("Pomiń", () => finishTurn("skip"), "button subtle"));
  openModal(surprise ? "Niespodzianka!" : "Wasz moment.", content, controls, () => finishTurn("skip"), surprise ? "surprise-modal" : "task-modal");
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { warn("Pełny ekran jest niedostępny w tej przeglądarce. Możesz użyć klawisza F11."); }
}
const actions = {
  home: () => navigate("home"),
  setup: (count = 4) => {
    const size = validatePlayerCount(count);
    setupNames = Array.from({ length: size }, (_, i) => `Gracz ${i + 1}`);
    navigate("setup");
  },
  resume: () => navigate("game"),
  rules: rulesModal,
  editor: () => {
    if (game && game.phase !== "finished") return;
    navigate("editor");
  },
  start,
  roll,
  players: () => {
    if (busy || locked || game?.phase !== "awaiting-roll") return;
    playersModal(game, entries => {
      if (busy || locked) return;
      game = updatePlayers(game, entries);
      storage.save("game", game);
      render();
      document.querySelector("#turn-action")?.focus();
    });
  },
  next: () => finishTurn(),
  replay: () => start(game.players.map(player => player.name), true),
  end: () => {
    if (busy) return;
    confirm("Zakończyć tę grę?", "Postęp tej rozgrywki zostanie usunięty. Karty i własne zadania zostaną zachowane.", () => {
      if (locked) return;
      storage.clearGame();
      game = null;
      navigate("home");
    });
  },
};

function render() {
  document.querySelectorAll("dialog").forEach(dialog => dialog.close());
  const shell = el("div", "app-shell");
  const header = el("header", "site-header");
  const brand = button("", actions.home, "brand");
  const brandIcon = el("span", "brand-icon");
  brandIcon.append(icon("dice"));
  const brandText = el("span", "brand-text");
  brandText.append(el("strong", "", "sylwestrowy"), el("span", "", "CHIŃCZYK"));
  brand.append(brandIcon, brandText);
  const nav = el("nav", "main-nav");
  nav.setAttribute("aria-label", "Nawigacja główna");
  nav.append(button("Gra", game ? actions.resume : actions.home, `nav-link ${screen !== "editor" ? "selected" : ""}`));
  const editorButton = button("Zadania", actions.editor, `nav-link ${screen === "editor" ? "selected" : ""}`);
  editorButton.disabled = !!game && game.phase !== "finished";
  if (editorButton.disabled) editorButton.title = "Zakończ bieżącą grę, aby zmienić talię.";
  nav.append(editorButton, button("Jak grać", actions.rules, "nav-link"));
  const right = el("div", "header-right");
  const local = el("span", "local-status");
  local.append(el("span", "live-dot"), localStatus = el("span"));
  drawLocalStatus();
  right.append(local, withIcon("Pełny ekran", "expand", fullscreen, "button subtle small-button"));
  header.append(brand, nav, right);
  const main = el("main");
  main.id = "main";
  noticeArea = el("div", "notices");
  noticeArea.setAttribute("role", "status");
  drawNotices();
  main.append(noticeArea);
  view = null;
  share = null;
  if (screen === "home") view = homeView(game, cards, actions);
  else if (screen === "setup") view = setupView(cards, setupNames, actions);
  else if (screen === "editor") {
    if (sync) share = shareView(sync, shareLink, { onShare: shareDeck, onLeave: leaveDeck });
    view = editorView(cards, next => {
      if (locked) return false;
      if (sync?.code) { sync.save(next); return true; }
      cards = next;
      return storage.save("cards", cards);
    }, actions.home, { shared: () => !!sync?.code, sharePanel: share?.root });
  } else if (game) view = game.phase === "finished" && !busy ? endView(game, actions) : gameView(game, busy, actions);
  if (view) main.append(view);
  const footer = el("footer", "site-footer");
  const safe = el("span", "footer-note");
  safe.append(icon("spark"), document.createTextNode("Dobra zabawa, zero presji. Każde zadanie możesz pominąć. Toasty mogą być bezalkoholowe."));
  footer.append(safe, el("span", "footer-signature", "DLA WASZEJ EKIPY · 18+"));
  shell.append(header, main, footer);
  app.replaceChildren(shell);
  const title = document.querySelector("h1");
  if (title) title.tabIndex = -1;
  taskModal();
}

window.addEventListener("storage", event => {
  if (event.key !== null && !Object.values(KEYS).includes(event.key)) return;
  locked = true;
  document.querySelectorAll("dialog").forEach(dialog => dialog.close());
  const controls = el("div", "actions");
  controls.append(button("Wczytaj aktualny zapis", () => location.reload(), "button primary"));
  openModal("Gra zmieniła się w innej karcie.", el("p", "muted", "Sterowanie zostało wstrzymane, aby nie nadpisać postępu. Korzystaj z jednego aktywnego ekranu."), controls, () => {});
});
window.addEventListener("hashchange", () => {
  const code = codeFromHash(location.hash);
  if (sync && code && code !== sync.code) location.reload();
});
window.addEventListener("online", () => sync?.flush());
joinDeck();
render();
