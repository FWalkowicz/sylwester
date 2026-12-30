import { createStorage, KEYS } from "../src/storage.js";
import { DEFAULT_TASKS } from "../src/data/tasks.js";
import { test, assert, fresh } from "./game.test.js";

function memory() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}
test("Zapis: odczyt gry i kart", () => {
  const store = createStorage(() => memoryStore);
  const memoryStore = memory();
  assert(store.load("game") === null);
  assert(store.save("game", fresh()));
  assert(store.save("cards", DEFAULT_TASKS));
  assert(store.load("game").players[0].name === "Ala");
  assert(store.load("cards").length === DEFAULT_TASKS.length);
  store.clearGame();
  assert(store.load("game") === null && store.load("cards") !== null);
});
test("Zapis: uszkodzony JSON nie kasuje talii", () => {
  const backend = memory();
  const warnings = [];
  const store = createStorage(() => backend, text => warnings.push(text));
  store.save("cards", DEFAULT_TASKS);
  backend.setItem(KEYS.game, "{");
  assert(store.load("game") === null && warnings.length === 1);
  assert(store.load("cards").length === DEFAULT_TASKS.length);
});
test("Zapis: niezgodne wersje i niepoprawne dane", () => {
  const backend = memory();
  const store = createStorage(() => backend);
  backend.setItem(KEYS.cards, JSON.stringify({ version: 2, cards: DEFAULT_TASKS }));
  backend.setItem(KEYS.game, JSON.stringify({ ...fresh(), currentPlayerIndex: 90 }));
  assert(store.load("cards") === null && store.load("game") === null);
});
test("Zapis: niedostępna pamięć i pełny magazyn", () => {
  const warnings = [];
  const store = createStorage(() => { throw new Error("SecurityError"); }, text => warnings.push(text));
  assert(store.load("game") === null);
  assert(!store.save("game", fresh()) && !store.clearGame() && !store.available);
  assert(warnings.length === 3);
  const full = createStorage(() => ({ setItem() { throw new Error("QuotaExceededError"); } }));
  assert(!full.save("game", fresh()) && !full.available);
});
