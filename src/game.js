import { BOARD, playerColor, FINISH } from "./board.js";
import { validCards } from "./data/tasks.js";

export function randomInt(max, next = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
  if (!Number.isInteger(max) || max < 1 || max > 2 ** 32) throw new Error("Niepoprawny zakres losowania.");
  const limit = Math.floor(2 ** 32 / max) * max;
  let value;
  do { value = next(); } while (value >= limit);
  return value % max;
}

export function shuffle(values, random = randomInt) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function validatePlayerCount(count) {
  if (!Number.isSafeInteger(count) || count < 2) {
    throw new Error("Wpisz całkowitą liczbę graczy, co najmniej 2.");
  }
  return count;
}

export function validateNames(names) {
  if (!Array.isArray(names)) throw new Error("Niepoprawna lista graczy.");
  validatePlayerCount(names.length);
  if (names.some(name => typeof name !== "string" || !name.trim() || name.trim().length > 24)) {
    throw new Error("Każde imię musi mieć od 1 do 24 znaków.");
  }
  const clean = names.map(name => name.trim());
  if (new Set(clean.map(name => name.toLocaleLowerCase("pl"))).size !== names.length) {
    throw new Error("Imiona nie mogą się powtarzać. Dodaj inicjał lub pseudonim.");
  }
  return clean;
}

export function createGame(names, cards, random = randomInt) {
  const clean = validateNames(names);
  if (!validCards(cards)) throw new Error("Niepoprawny zestaw kart.");
  const active = cards.filter(card => card.enabled);
  if (!active.length) throw new Error("Włącz przynajmniej jedną kartę w edytorze.");
  return {
    version: 1,
    players: clean.map((name, i) => ({ id: `player-${i + 1}`, name, color: playerColor(i + 1), marker: i + 1, position: 0 })),
    currentPlayerIndex: 0, phase: "awaiting-roll", lastRoll: null,
    cardsSnapshot: structuredClone(active), deckOrder: shuffle(active.map(card => card.id), random),
    deckIndex: 0, lastCardId: null, pendingCardId: null, winnerId: null,
    turnNumber: 1, history: ["Zaczynamy! Wszystkie pionki na starcie."],
  };
}

function log(state, text) {
  state.history = [text, ...state.history].slice(0, 10);
}

export function updatePlayers(state, entries) {
  if (state.phase !== "awaiting-roll") throw new Error("Zmień graczy przed następnym rzutem, po zakończeniu zadania.");
  const names = validateNames(entries?.map(entry => entry?.name));
  const existing = new Map(state.players.map(player => [player.id, player]));
  const retained = entries.filter(entry => entry.id !== null).map(entry => entry.id);
  if (new Set(retained).size !== retained.length || retained.some(id => !existing.has(id))) {
    throw new Error("Niepoprawna lista graczy.");
  }
  const used = new Set(retained.map(id => existing.get(id).marker));
  const next = structuredClone(state);
  let freeMarker = 1;
  next.players = entries.map((entry, i) => {
    if (entry.id !== null) return { ...existing.get(entry.id), name: names[i] };
    while (used.has(freeMarker)) freeMarker++;
    const marker = freeMarker;
    used.add(marker);
    return { id: `player-${marker}`, name: names[i], marker, color: playerColor(marker), position: 0 };
  });
  // Po usunięciu bieżącej osoby wybieramy następną pozostałą ze starej kolejności.
  const oldOrder = [...state.players.slice(state.currentPlayerIndex), ...state.players.slice(0, state.currentPlayerIndex)];
  const current = oldOrder.find(player => retained.includes(player.id));
  next.currentPlayerIndex = current ? next.players.findIndex(player => player.id === current.id) : 0;
  if (!retained.includes(state.players[state.currentPlayerIndex].id)) next.turnNumber++;
  log(next, `Zaktualizowano skład. Liczba graczy: ${next.players.length}.`);
  return next;
}

export function rollGame(state, random = randomInt) {
  if (state.phase !== "awaiting-roll") return state;
  const next = structuredClone(state);
  const player = next.players[next.currentPlayerIndex];
  next.lastRoll = random(6) + 1;
  player.position = Math.min(FINISH, player.position + next.lastRoll);
  log(next, `${player.name}: ${next.lastRoll} na kostce, pole ${player.position === FINISH ? "META" : player.position}.`);
  if (player.position === FINISH) {
    next.phase = "finished";
    next.winnerId = player.id;
    log(next, `${player.name} wygrywa!`);
  } else if (BOARD[player.position].type === "rest") {
    next.phase = "awaiting-next";
  } else {
    if (next.deckIndex === next.deckOrder.length) {
      next.deckOrder = shuffle(next.deckOrder, random);
      if (next.deckOrder.length > 1 && next.deckOrder[0] === next.lastCardId) {
        [next.deckOrder[0], next.deckOrder[1]] = [next.deckOrder[1], next.deckOrder[0]];
      }
      next.deckIndex = 0;
    }
    next.pendingCardId = next.deckOrder[next.deckIndex++];
    next.lastCardId = next.pendingCardId;
    next.phase = "awaiting-task";
  }
  return next;
}

export function advanceTurn(state, outcome = "done") {
  if (!["awaiting-task", "awaiting-next"].includes(state.phase)) return state;
  const next = structuredClone(state);
  const name = next.players[next.currentPlayerIndex].name;
  log(next, next.phase === "awaiting-next" ? `${name}: chwila odpoczynku.` :
    `${name}: ${outcome === "skip" ? "zadanie pominięte, bez kary" : "zadanie wykonane"}.`);
  next.currentPlayerIndex = (next.currentPlayerIndex + 1) % next.players.length;
  next.turnNumber++;
  next.phase = "awaiting-roll";
  next.pendingCardId = null;
  return next;
}

export function validGame(state) {
  try {
    if (!state || state.version !== 1) return false;
    validateNames(state.players.map(player => player.name));
    if (new Set(state.players.map(player => player.id)).size !== state.players.length) return false;
    if (!state.players.every(player => Number.isSafeInteger(player.marker) && player.marker >= 1 &&
      player.id === `player-${player.marker}` && player.color === playerColor(player.marker) &&
      Number.isInteger(player.position) && player.position >= 0 && player.position <= FINISH)) return false;
    if (!Number.isInteger(state.currentPlayerIndex) || state.currentPlayerIndex < 0 ||
      state.currentPlayerIndex >= state.players.length) return false;
    if (!["awaiting-roll", "awaiting-task", "awaiting-next", "finished"].includes(state.phase)) return false;
    if (!validCards(state.cardsSnapshot) || !state.cardsSnapshot.length || state.cardsSnapshot.some(card => !card.enabled)) return false;
    const ids = new Set(state.cardsSnapshot.map(card => card.id));
    if (!Array.isArray(state.deckOrder) || state.deckOrder.length !== ids.size ||
      new Set(state.deckOrder).size !== ids.size || !state.deckOrder.every(id => ids.has(id))) return false;
    if (!Number.isInteger(state.deckIndex) || state.deckIndex < 0 || state.deckIndex > ids.size) return false;
    if (state.lastCardId !== null && !ids.has(state.lastCardId)) return false;
    if (state.deckIndex > 0 && state.lastCardId !== state.deckOrder[state.deckIndex - 1]) return false;
    if (state.deckIndex === 0 && state.lastCardId !== null) return false;
    if (!(state.lastRoll === null || (Number.isInteger(state.lastRoll) && state.lastRoll >= 1 && state.lastRoll <= 6))) return false;
    if (!Number.isInteger(state.turnNumber) || state.turnNumber < 1) return false;
    if (!Array.isArray(state.history) || state.history.length > 10 ||
      !state.history.every(item => typeof item === "string" && item.length <= 250)) return false;
    const current = state.players[state.currentPlayerIndex];
    if (state.phase === "awaiting-task") {
      if (!ids.has(state.pendingCardId) || state.pendingCardId !== state.lastCardId ||
        !["task", "surprise"].includes(BOARD[current.position].type)) return false;
    } else if (state.pendingCardId !== null) return false;
    if (state.phase === "awaiting-next" && BOARD[current.position].type !== "rest") return false;
    if (state.phase !== "awaiting-roll" && state.lastRoll === null) return false;
    if (state.phase === "finished") {
      if (state.winnerId !== current.id || current.position !== FINISH ||
        state.players.some(player => player.id !== state.winnerId && player.position === FINISH)) return false;
    } else if (state.winnerId !== null || state.players.some(player => player.position === FINISH)) return false;
    return true;
  } catch {
    return false;
  }
}
