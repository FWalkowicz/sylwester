import { createGame, rollGame, advanceTurn, validGame, randomInt, updatePlayers, validatePlayerCount } from "../src/game.js";
import { BOARD, COLORS, playerColor } from "../src/board.js";
import { DEFAULT_TASKS, validCards } from "../src/data/tasks.js";

export const results = [];
export function assert(value, message = "Niespełniony warunek") { if (!value) throw new Error(message); }
export function test(name, run) {
  try { run(); results.push({ name, ok: true }); }
  catch (error) { results.push({ name, ok: false, error: error.message }); }
}
function throws(run) {
  let thrown = false;
  try { run(); } catch { thrown = true; }
  assert(thrown, "Oczekiwano odrzucenia danych");
}
const cards = DEFAULT_TASKS.filter(card => card.enabled).slice(0, 3);
export const fresh = () => createGame(["Ala", "Ola"], cards, () => 0);

test("Materiały: poprawne dane i domyślnie wyłączone karty do przeglądu", () => {
  assert(validCards(DEFAULT_TASKS));
  assert(DEFAULT_TASKS.filter(card => card.needsReview).every(card => !card.enabled));
});
test("Plansza: 48 unikalnych pól, sąsiadujące kroki wężyka", () => {
  assert(BOARD.length === 48 && new Set(BOARD.map(field => `${field.row}:${field.column}`)).size === 48);
  BOARD.slice(1).forEach((field, i) => assert(
    Math.abs(field.row - BOARD[i].row) + Math.abs(field.column - BOARD[i].column) === 1,
  ));
});
test("Konfiguracja: 2, 12, 13, 14, 30 i 100 graczy", () => {
  for (const count of [2, 12, 13, 14, 30, 100]) {
    const state = createGame(Array.from({ length: count }, (_, i) => `Gracz ${i}`), cards);
    assert(validGame(JSON.parse(JSON.stringify(state))));
    assert(state.players.every(player => player.color === playerColor(player.marker)));
    state.players.slice(0, 12).forEach((player, i) => assert(player.color === COLORS[i]));
  }
});
test("Liczba graczy: odrzucanie pustych, ułamkowych i nieprawidłowych wartości", () => {
  [NaN, Infinity, -1, 0, 1, 2.5, null, "14", Number.MAX_SAFE_INTEGER + 1]
    .forEach(count => throws(() => validatePlayerCount(count)));
  assert(validatePlayerCount(14) === 14 && validatePlayerCount(1000) === 1000);
});
test("Konfiguracja: niepoprawna liczba i imiona", () => {
  [[], ["A"], Array(13).fill("A"), ["", "B"], ["A", " a "], ["A".repeat(25), "B"]]
    .forEach(names => throws(() => createGame(names, cards)));
});
test("Konfiguracja: pusta i wyłączona talia", () => {
  throws(() => createGame(["A", "B"], []));
  throws(() => createGame(["A", "B"], cards.map(card => ({ ...card, enabled: false }))));
});
test("Kostka: granice i odrzucanie nierównego rozkładu", () => {
  assert(randomInt(6, () => 0) === 0);
  assert(randomInt(6, () => 5) === 5);
  const values = [2 ** 32 - 1, 4];
  assert(randomInt(6, () => values.shift()) === 4);
  for (let i = 0; i < 100; i++) assert(randomInt(6) < 6);
});
test("Rzut: brak mutacji, blokada ponownego rzutu, poprawny zapis", () => {
  const first = fresh();
  const rolled = rollGame(first, () => 0);
  assert(first.players[0].position === 0 && rolled.players[0].position === 1);
  assert(rollGame(rolled) === rolled && validGame(rolled));
  assert(validGame(JSON.parse(JSON.stringify(rolled))));
});
test("Szóstka: jedna tura, brak zbijania", () => {
  const state = fresh();
  state.players[1].position = 6;
  const rolled = rollGame(state, () => 5);
  assert(rolled.players.every(player => player.position === 6));
  assert(advanceTurn(rolled).currentPlayerIndex === 1);
});
test("Pominięcie i wykonanie: te same pozycje i następny gracz", () => {
  const state = rollGame(fresh(), () => 0);
  const done = advanceTurn(state);
  const skipped = advanceTurn(state, "skip");
  assert(JSON.stringify(done.players) === JSON.stringify(skipped.players));
  assert(done.currentPlayerIndex === skipped.currentPlayerIndex && validGame(skipped));
});
test("Tury: pełny obieg dla 30 graczy", () => {
  let state = createGame(Array.from({ length: 30 }, (_, i) => String(i)), cards, () => 0);
  for (let i = 0; i < 30; i++) {
    assert(state.currentPlayerIndex === i);
    state = advanceTurn(rollGame(state, () => 0));
  }
  assert(state.currentPlayerIndex === 0 && state.turnNumber === 31 && validGame(state));
});
test("Odpoczynek: bez karty, poprawne przejście", () => {
  const rolled = rollGame(fresh(), () => 4);
  assert(rolled.phase === "awaiting-next" && rolled.deckIndex === 0 && validGame(rolled));
  assert(advanceTurn(rolled).phase === "awaiting-roll");
});
test("Meta: dokładny wynik oraz przekroczenie, blokada dalszej gry", () => {
  for (const position of [46, 45]) {
    const state = fresh();
    state.players[0].position = position;
    const done = rollGame(state, () => position === 46 ? 0 : 5);
    assert(done.players[0].position === 47 && done.phase === "finished" && validGame(done));
    assert(rollGame(done) === done && advanceTurn(done) === done);
  }
});
test("Talia: bez powtórzeń, ponowne tasowanie bez powtórki na granicy", () => {
  let state = fresh();
  const drawn = [];
  for (let i = 0; i < 4; i++) {
    state.players[state.currentPlayerIndex].position = 0;
    state = rollGame(state, () => 0);
    drawn.push(state.pendingCardId);
    state = advanceTurn(state);
  }
  assert(new Set(drawn.slice(0, 3)).size === 3 && drawn[2] !== drawn[3]);
});
test("Talia z jedną kartą i niezależna kopia danych", () => {
  const single = structuredClone(cards.slice(0, 1));
  let state = createGame(["A", "B"], single);
  single[0].text = "zmiana";
  assert(state.cardsSnapshot[0].text !== "zmiana");
  state = rollGame(advanceTurn(rollGame(state, () => 0)), () => 0);
  assert(state.phase === "awaiting-task" && validGame(state));
});
test("Walidacja: uszkodzone indeksy, powiązania, wersja i pozycje", () => {
  const changes = [
    state => { state.version = 2; },
    state => { state.players[0].position = 48; },
    state => { state.currentPlayerIndex = -1; },
    state => { state.deckOrder[0] = "missing"; },
    state => { state.phase = "awaiting-task"; },
    state => { state.winnerId = state.players[0].id; },
    state => { state.lastRoll = 7; },
    state => { state.deckIndex = 99; },
    state => { state.turnNumber = 0; },
  ];
  changes.forEach(change => { const state = fresh(); change(state); assert(!validGame(state)); });
  assert(!validGame(null) && !validGame({}));
});

test("Edycja graczy: nazwy, pozycje, talia i zapis bez mutacji", () => {
  const state = advanceTurn(rollGame(fresh(), () => 0));
  const updated = updatePlayers(state, state.players.map(player => ({ id: player.id, name: `Nowa ${player.name}` })));
  assert(state.players[0].name === "Ala" && updated.players[0].name === "Nowa Ala");
  assert(updated.players[0].position === 1 && updated.currentPlayerIndex === state.currentPlayerIndex);
  assert(JSON.stringify(updated.deckOrder) === JSON.stringify(state.deckOrder) && updated.deckIndex === state.deckIndex);
  assert(validGame(JSON.parse(JSON.stringify(updated))));
});
test("Edycja graczy: usunięcie ze środka zachowuje numery i aktualną osobę", () => {
  const state = createGame(["A", "B", "C", "D"], cards);
  state.currentPlayerIndex = 2;
  state.players[2].position = 19;
  const updated = updatePlayers(state, [state.players[0], state.players[2], state.players[3]]);
  assert(updated.currentPlayerIndex === 1 && updated.players[1].marker === 3);
  assert(updated.players[1].position === 19 && validGame(updated));
  const duplicate = structuredClone(updated);
  duplicate.players[1] = { ...duplicate.players[0], name: "Ktoś" };
  assert(!validGame(duplicate));
});
test("Edycja graczy: usunięcie bieżącej osoby przekazuje turę z zawijaniem", () => {
  for (const current of [1, 3]) {
    const state = createGame(["A", "B", "C", "D"], cards);
    state.currentPlayerIndex = current;
    const entries = state.players.filter((_, i) => i !== current);
    entries.push({ id: null, name: "Nowa osoba" });
    const updated = updatePlayers(state, entries);
    assert(updated.players[updated.currentPlayerIndex].name === (current === 1 ? "C" : "A"));
    assert(updated.turnNumber === 2 && validGame(updated));
    assert(updated.players.at(-1).position === 0);
  }
});
test("Edycja graczy: dodanie ponad 12 i całkowita wymiana składu", () => {
  const state = fresh();
  const entries = [...state.players, ...Array.from({ length: 28 }, (_, i) => ({ id: null, name: `Nowy ${i}` }))];
  const full = updatePlayers(state, entries);
  assert(full.players.length === 30 && validGame(full));
  const reduced = updatePlayers(full, full.players.slice(12, 26));
  const expanded = updatePlayers(reduced, [...reduced.players, { id: null, name: "Dodany" }]);
  assert(expanded.players.at(-1).marker === 1 && validGame(expanded));
  assert(expanded.players[0].marker === 13 && expanded.players[0].color === full.players[12].color);
  const replaced = updatePlayers(state, [{ id: null, name: "X" }, { id: null, name: "Y" }]);
  assert(replaced.currentPlayerIndex === 0 && validGame(replaced));
});
test("Edycja graczy: niepoprawne dane i niedozwolone fazy", () => {
  const state = fresh();
  [
    [], [state.players[0]], Array(13).fill({ id: null, name: "Nowy" }),
    [{ id: null, name: " " }, state.players[0]],
    [{ id: null, name: "Ala" }, state.players[0]],
    [{ id: "nieznany", name: "X" }, state.players[0]],
    [{ ...state.players[0], name: "X" }, state.players[0]],
  ].forEach(entries => throws(() => updatePlayers(state, entries)));
  const task = rollGame(state, () => 0);
  const rest = rollGame(state, () => 4);
  const nearFinish = fresh();
  nearFinish.players[0].position = 46;
  [task, rest, rollGame(nearFinish, () => 0)].forEach(game => throws(() => updatePlayers(game, game.players)));
});
