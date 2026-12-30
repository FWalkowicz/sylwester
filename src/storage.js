import { validGame } from "./game.js";
import { validCards } from "./data/tasks.js";

export const KEYS = { cards: "sylwester.cards.v1", game: "sylwester.game.v1" };

export function createStorage(getStore = () => window.localStorage, warn = () => {}) {
  let available = true;
  function failure() {
    available = false;
    warn("Zapis na urządzeniu jest niedostępny. Gra działa w pamięci; odświeżenie może utracić zmiany.");
  }
  function load(kind) {
    let raw;
    try { raw = getStore().getItem(KEYS[kind]); } catch { failure(); return null; }
    if (raw === null) return null;
    try {
      const value = JSON.parse(raw);
      const valid = kind === "game" ? validGame(value) :
        value?.version === 1 && validCards(value.cards);
      if (!valid) throw new Error("Niepoprawny zapis");
      return kind === "game" ? value : value.cards;
    } catch {
      warn(`Nie można odczytać zapisu ${kind === "game" ? "gry" : "kart"}. Możesz zacząć od nowa. Inne zapisy pozostają bez zmian.`);
      return null;
    }
  }
  function save(kind, value) {
    try {
      getStore().setItem(KEYS[kind], JSON.stringify(kind === "cards" ? { version: 1, cards: value } : value));
      return true;
    } catch { failure(); return false; }
  }
  function clearGame() {
    try { getStore().removeItem(KEYS.game); return true; } catch { failure(); return false; }
  }
  return { load, save, clearGame, get available() { return available; } };
}
