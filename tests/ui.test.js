import { createGame, rollGame } from "../src/game.js";
import { DEFAULT_TASKS } from "../src/data/tasks.js";
import { KEYS } from "../src/storage.js";
import { SHARED_KEY } from "../src/sync.js";

const backups = Object.fromEntries([...Object.values(KEYS), SHARED_KEY].map(key => [key, localStorage.getItem(key)]));
localStorage.removeItem(SHARED_KEY);
let frame;
let doc;
let win;
let failed = 0;
let passed = 0;
const errors = [];
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const gameData = () => JSON.parse(localStorage.getItem(KEYS.game));
async function waitFor(check) {
  for (let i = 0; i < 300; i++) {
    if (check()) return;
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  throw new Error("Przekroczono czas oczekiwania.");
}
async function test(name, run) {
  const row = document.createElement("li");
  try { await run(); row.textContent = `OK: ${name}`; passed++; }
  catch (error) { row.textContent = `BŁĄD: ${name}: ${error.message}`; failed++; }
  document.querySelector("#results").append(row);
}
async function load(state = null, cards = DEFAULT_TASKS, size = [1366, 768]) {
  frame?.remove();
  if (state) localStorage.setItem(KEYS.game, JSON.stringify(state));
  else localStorage.removeItem(KEYS.game);
  localStorage.setItem(KEYS.cards, JSON.stringify({ version: 1, cards }));
  frame = document.createElement("iframe");
  frame.width = size[0];
  frame.height = size[1];
  frame.src = new URL("../", import.meta.url).href;
  document.querySelector("#frame-container").append(frame);
  await new Promise(resolve => frame.addEventListener("load", resolve, { once: true }));
  win = frame.contentWindow;
  doc = frame.contentDocument;
  win.addEventListener("error", event => errors.push(event.message));
  win.addEventListener("unhandledrejection", event => errors.push(String(event.reason)));
  // Deterministyczna kostka i brak oczekiwania na animację tylko w środowisku testowym.
  win.crypto.getRandomValues = values => values.fill(0);
  win.matchMedia = query => ({ matches: query.includes("reduced-motion") });
  await waitFor(() => doc.querySelector(".home"));
}
function click(text, root = doc.querySelector("dialog[open]") || doc) {
  const target = [...root.querySelectorAll("button")].find(item => item.textContent.trim() === text);
  assert(target && !target.disabled, `Brak aktywnego przycisku: ${text}`);
  target.click();
}
function input(node, value, kind = "input") {
  node.value = value;
  node.dispatchEvent(new win.Event(kind, { bubbles: true }));
}
function noOverflow() {
  assert(doc.documentElement.scrollWidth <= win.innerWidth, `Strona wychodzi poza ekran: ${doc.documentElement.scrollWidth}/${win.innerWidth}`);
}
const names = Array.from({ length: 12 }, (_, i) => `Gracz ${i + 1}`);
try {
  await test("Ekran główny: ręczny wybór 2, 13, 14 i 30 osób oraz wznowienie gry", async () => {
    for (const count of [2, 13, 14, 30]) {
      await load(null, DEFAULT_TASKS, [390, 844]);
      const choice = doc.querySelector("#home-player-count");
      assert(choice.type === "number" && !choice.hasAttribute("max"), "Pole nadal ogranicza liczbę graczy");
      input(choice, String(count), "change");
      noOverflow();
      click("Zaczynamy grę");
      assert(doc.querySelector("#player-count").value === String(count), "Nie przeniesiono liczby osób");
      assert(doc.querySelectorAll(".player-field input").length === count, "Niepoprawna liczba imion");
      click("Rozpocznij grę →");
      assert(gameData().players.length === count, "Niepoprawny skład");
      const saved = gameData();
      await load(saved);
      click("Wznów grę");
      assert(doc.querySelectorAll(".roster-row").length === count, "Brak graczy po odświeżeniu");
      if (count > 12) {
        const crowded = doc.querySelector(".crowded-tokens");
        assert(crowded.querySelectorAll(".token").length === count, "Zgubiono pionki");
        assert(crowded.scrollHeight > crowded.clientHeight, "Brak przewijania pionków");
        const tile = crowded.closest(".tile").getBoundingClientRect();
        assert(crowded.getBoundingClientRect().bottom <= tile.bottom, "Pionki wychodzą poza pole");
        crowded.scrollTop = crowded.scrollHeight;
        assert(crowded.scrollTop > 0, "Nie można przewinąć pola");
      }
    }
    await load(createGame(["Ala", "Ola"], DEFAULT_TASKS));
    input(doc.querySelector("#home-player-count"), "6", "change");
    click("Wznów grę");
    assert(gameData().players.length === 2, "Wybór dla nowej gry zmienił wznowioną grę");
    doc.querySelector("button.brand").click();
    input(doc.querySelector("#home-player-count"), "6", "change");
    click("Nowa gra");
    assert(doc.querySelectorAll(".player-field input").length === 6, "Nie użyto wyboru dla nowej gry");
    assert(gameData().players.length === 2, "Konfiguracja nadpisała grę przed potwierdzeniem");
  });
  await test("Start, konfiguracja 2 osób i bezpieczne imiona", async () => {
    await load();
    click("Zaczynamy grę");
    input(doc.querySelector("#player-count"), "2", "change");
    const fields = doc.querySelectorAll(".player-field input");
    input(fields[0], "<b>Ala</b>");
    click("Rozpocznij grę →");
    assert(gameData().players.length === 2, "Zła liczba osób");
    assert(doc.querySelector(".current-player").textContent.includes("<b>Ala</b>"), "Zmieniona treść imienia");
    assert(!doc.querySelector(".current-player b"), "Imię zostało wykonane jako HTML");
  });
  await test("Wielokrotny rzut, karta, odświeżenie i Escape bez kary", async () => {
    doc.querySelector("#turn-action").click();
    doc.querySelector("#turn-action").click();
    await waitFor(() => doc.querySelector("dialog[open]"));
    const before = gameData();
    assert(before.players[0].position === 1, "Powtórzony rzut");
    assert(doc.querySelector("dialog[open]").contains(doc.activeElement), "Fokus poza modalem");
    const text = doc.querySelector(".big-task").textContent;
    await load(before);
    click("Wznów grę");
    assert(doc.querySelector(".big-task").textContent === text, "Inna karta po odświeżeniu");
    const dialog = doc.querySelector("dialog[open]");
    dialog.dispatchEvent(new win.Event("cancel", { cancelable: true }));
    assert(gameData().currentPlayerIndex === 1 && gameData().players[0].position === 1, "Zła kolej lub kara");
    assert(doc.activeElement.id === "turn-action", "Fokus nie wrócił do rzutu");
  });
  await test("12 pionków mieści się na starcie, ekran 1920×1080", async () => {
    await load(createGame(names, DEFAULT_TASKS), DEFAULT_TASKS, [1920, 1080]);
    click("Wznów grę");
    const tile = doc.querySelector('[data-position="0"]');
    const rect = tile.getBoundingClientRect();
    const tokens = [...tile.querySelectorAll(".token")];
    assert(tokens.length === 12, "Brak pionków");
    assert(tokens.every(token => {
      const box = token.getBoundingClientRect();
      return box.left >= rect.left && box.right <= rect.right && box.top >= rect.top && box.bottom <= rect.bottom;
    }), "Pionki nie mieszczą się na polu");
    noOverflow();
  });
  await test("Gra na 1366×768 i 390×844, przewijana tylko plansza", async () => {
    for (const size of [[1366, 768], [390, 844]]) {
      frame.width = size[0]; frame.height = size[1];
      await new Promise(resolve => setTimeout(resolve, 30));
      noOverflow();
      const mainButton = doc.querySelector("#turn-action").getBoundingClientRect();
      assert(mainButton.width > 100 && mainButton.left >= 0 && mainButton.right <= win.innerWidth, "Przycisk poza ekranem");
      if (size[0] === 390) {
        const board = doc.querySelector(".board-scroll");
        assert(board.scrollWidth > board.clientWidth, "Brak przewijania planszy");
        const panel = doc.querySelector(".game-sidebar").getBoundingClientRect();
        assert(panel.top >= doc.querySelector(".board-panel").getBoundingClientRect().bottom, "Panel nie jest pod planszą");
      }
    }
  });
  await test("Ekran startowy i edytor bez przepełnienia na telefonie", async () => {
    await load(null, DEFAULT_TASKS, [390, 844]);
    noOverflow();
    click("Zadania");
    noOverflow();
  });
  await test("Edytor: dodawanie, treść HTML jako tekst, wyłączenie i trwałość", async () => {
    click("+ Dodaj zadanie");
    input(doc.querySelector("dialog[open] textarea"), "<b>Testowa karta</b>");
    click("Zapisz zadanie");
    input(doc.querySelector('input[type="search"]'), "Testowa karta");
    assert(doc.querySelectorAll(".task-row").length === 1, "Nie odnaleziono dodanej karty");
    assert(!doc.querySelector(".task-text b"), "Treść została wykonana jako HTML");
    click("Edytuj");
    input(doc.querySelector("dialog[open] textarea"), "<b>Testowa karta po edycji</b>");
    click("Zapisz zadanie");
    doc.querySelector(".toggle-label input").click();
    const saved = JSON.parse(localStorage.getItem(KEYS.cards)).cards;
    await load(null, saved);
    click("Zadania");
    input(doc.querySelector('input[type="search"]'), "Testowa karta po edycji");
    assert(doc.querySelectorAll(".task-row").length === 1, "Brak zmienionej karty po odświeżeniu");
    assert(!doc.querySelector(".toggle-label input").checked, "Wyłączenie nie zostało zapisane");
  });
  await test("Pusta talia blokuje rozpoczęcie", async () => {
    await load(null, []);
    click("Zaczynamy grę");
    assert(doc.querySelector('button[type="submit"]').disabled, "Można zacząć bez kart");
  });
  await test("Pełna rozgrywka dwóch osób, wykonanie, meta i rewanż", async () => {
    await load(createGame(["Ala", "Ola"], DEFAULT_TASKS));
    click("Wznów grę");
    for (let i = 0; i < 100 && gameData().phase !== "finished"; i++) {
      click("Rzuć kostką");
      await waitFor(() => doc.querySelector("dialog[open]") || doc.querySelector(".end-page") ||
        (!doc.querySelector(".rolling") && !doc.querySelector("#turn-action")?.disabled));
      if (doc.querySelector("dialog[open]")) click(i % 2 ? "Pomiń" : "Wykonane");
      else if (gameData().phase === "awaiting-next") click("Następna tura →");
    }
    assert(gameData().phase === "finished" && doc.querySelector(".end-page"), "Brak zwycięzcy");
    const done = gameData();
    await load(done);
    click("Wznów grę");
    assert(doc.querySelector(".end-page"), "Nie odtworzono wyniku");
    click("Zagraj ponownie →");
    assert(gameData().players.every(player => player.position === 0), "Rewanż nie zeruje pozycji");
  });
  await test("Zakończenie wymaga potwierdzenia i zachowuje talię", async () => {
    click("Zakończ grę");
    click("Anuluj");
    assert(gameData(), "Anulowanie usunęło grę");
    click("Zakończ grę");
    click("Potwierdź");
    assert(gameData() === null && JSON.parse(localStorage.getItem(KEYS.cards)).cards.length > 0, "Usunięto talię lub pozostawiono grę");
  });
  await test("Edycja graczy: zmiana nazw i liczby, anulowanie, walidacja i zapis", async () => {
    const state = createGame(["Ala", "Ola", "Jan"], DEFAULT_TASKS);
    state.players[0].position = 7;
    state.currentPlayerIndex = 1;
    await load(state, DEFAULT_TASKS, [390, 844]);
    click("Wznów grę");
    click("Edytuj graczy");
    input(doc.querySelector(".players-modal[open] .player-field input"), "Anulowana");
    click("Anuluj");
    assert(gameData().players[0].name === "Ala", "Anulowanie zmieniło zapis");
    click("Edytuj graczy");
    input(doc.querySelector(".players-modal[open] .player-field input"), "Ola");
    click("Zapisz graczy");
    assert(doc.querySelector(".players-modal[open] .error").textContent.includes("powtarzać"), "Brak walidacji nazw");
    input(doc.querySelector(".players-modal[open] .player-field input"), "<b>Alicja</b>");
    input(doc.querySelector("dialog[open] #edit-player-count"), "4", "change");
    const modal = doc.querySelector("dialog[open]");
    assert(modal.scrollWidth === modal.clientWidth, "Formularz wychodzi poza ekran");
    click("Zapisz graczy");
    const saved = gameData();
    assert(saved.players.length === 4 && saved.players[0].position === 7, "Zmiana liczby wyzerowała pozycje");
    assert(saved.players[3].position === 0 && saved.currentPlayerIndex === 1, "Błędna pozycja nowej osoby lub tura");
    await load(saved);
    click("Wznów grę");
    assert(doc.querySelector(".roster").textContent.includes("<b>Alicja</b>") && !doc.querySelector(".roster b"), "Nazwa nie jest bezpiecznym tekstem");
    click("Edytuj graczy");
    doc.querySelector('dialog[open] [aria-label="Usuń gracza 2"]').click();
    assert(doc.querySelector(".players-modal[open]").textContent.includes("Ola"), "Brak ostrzeżenia o usunięciu");
    click("Zapisz graczy");
    assert(gameData().players[gameData().currentPlayerIndex].name === "Jan", "Nie przekazano tury");
    const withoutMiddle = gameData();
    await load(withoutMiddle);
    click("Wznów grę");
    assert(doc.querySelector(".current-player").textContent.includes("Jan"), "Nie odtworzono składu po usunięciu ze środka");
    click("Edytuj graczy");
    input(doc.querySelector("dialog[open] #edit-player-count"), "2", "change");
    assert([...doc.querySelectorAll(".players-modal[open] .player-field button")].every(button => button.disabled), "Można usunąć poniżej limitu");
    click("Zapisz graczy");
    assert(gameData().players.length === 2 && gameData().players[0].position === 7, "Nie zmniejszono liczby lub utracono pozycję");
  });
  await test("Liczba osób: walidacja i zmiana w konfiguracji bez utraty imion", async () => {
    await load();
    for (const value of ["", "1", "-3", "2.5"]) {
      input(doc.querySelector("#home-player-count"), value);
      click("Zaczynamy grę");
      assert(doc.querySelector(".home") && !doc.querySelector("#home-player-count").checkValidity(), "Przyjęto niepoprawną liczbę");
    }
    input(doc.querySelector("#home-player-count"), "14");
    click("Zaczynamy grę");
    input(doc.querySelector(".player-field input"), "Moje imię");
    input(doc.querySelector("#player-count"), "20", "change");
    assert(doc.querySelectorAll(".player-field input").length === 20, "Nie dodano pól");
    assert(doc.querySelector(".player-field input").value === "Moje imię", "Utracono imię");
    input(doc.querySelector("#player-count"), "", "change");
    click("Rozpocznij grę →");
    assert(gameData() === null, "Rozpoczęto grę z pustą liczbą");
    input(doc.querySelector("#player-count"), "13", "change");
    click("Rozpocznij grę →");
    assert(gameData().players.length === 13 && gameData().players[0].name === "Moje imię", "Nie zapisano ręcznego składu");
  });
  await test("Edycja składu: wzrost ponad 12, zmniejszenie i trwałość pionków", async () => {
    const state = createGame(Array.from({ length: 14 }, (_, i) => `Osoba ${i + 1}`), DEFAULT_TASKS);
    state.currentPlayerIndex = 13;
    state.players[13].position = 9;
    await load(state, DEFAULT_TASKS, [390, 844]);
    click("Wznów grę");
    click("Edytuj graczy");
    input(doc.querySelector("dialog[open] #edit-player-count"), "1", "change");
    click("Zapisz graczy");
    assert(gameData().players.length === 14, "Nieprawidłowa liczba zmieniła skład");
    input(doc.querySelector("dialog[open] #edit-player-count"), "30", "change");
    assert(doc.querySelectorAll("dialog[open] .player-field").length === 30, "Nie dodano graczy");
    click("Zapisz graczy");
    const saved = gameData();
    assert(saved.players.length === 30 && saved.players[13].position === 9 && saved.currentPlayerIndex === 13, "Utracono postęp");
    assert(new Set(saved.players.map(player => player.marker)).size === 30, "Powtarzające się pionki");
    await load(saved);
    click("Wznów grę");
    assert(doc.querySelector(".current-player").textContent.includes("Osoba 14"), "Nie przywrócono tury");
    click("Edytuj graczy");
    input(doc.querySelector("dialog[open] #edit-player-count"), "13", "change");
    click("Zapisz graczy");
    assert(gameData().players.length === 13 && gameData().currentPlayerIndex === 0, "Nie przekazano tury po zmniejszeniu");
    const reduced = gameData();
    await load(reduced);
    click("Wznów grę");
    assert(doc.querySelectorAll(".roster-row").length === 13, "Brak zmniejszonego składu po odświeżeniu");
  });
  await test("Edycja składu jest zablokowana do zakończenia tury", async () => {
    await load(rollGame(createGame(["A", "B"], DEFAULT_TASKS), () => 4));
    click("Wznów grę");
    const edit = [...doc.querySelectorAll("button")].find(button => button.textContent === "Edytuj graczy");
    assert(edit.disabled, "Można edytować w trakcie tury");
    click("Następna tura →");
    click("Edytuj graczy");
    assert(doc.querySelector("dialog[open].players-modal"), "Nie odblokowano edycji");
    click("Anuluj");
  });
  await test("Niespodzianka otwiera odmienny modal", async () => {
    const state = rollGame(createGame(["A", "B"], DEFAULT_TASKS), () => 2);
    await load(state);
    click("Wznów grę");
    assert(doc.querySelector(".surprise-modal"), "Brak oprawy niespodzianki");
    click("Pomiń");
  });
  await test("Zdarzenie drugiej karty blokuje sterowanie", async () => {
    win.dispatchEvent(new win.StorageEvent("storage", { key: KEYS.game }));
    assert(doc.querySelector("dialog[open]").textContent.includes("Gra zmieniła się"), "Brak blokady");
    const state = gameData();
    doc.querySelector("#turn-action").click();
    assert(JSON.stringify(gameData()) === JSON.stringify(state), "Rzut mimo blokady");
  });
  await test("Brak wyjątków JavaScript i zewnętrznych zasobów", async () => {
    assert(errors.length === 0, errors.join("; "));
    const external = win.performance.getEntriesByType("resource").filter(entry => new URL(entry.name).origin !== location.origin);
    assert(external.length === 0, "Wykryto zewnętrzne żądania");
  });
} finally {
  frame?.remove();
  for (const [key, value] of Object.entries(backups)) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }
  document.querySelector("#summary").textContent = `${passed}/${passed + failed} testów UI zaliczonych. Błędy: ${failed}.`;
  document.body.dataset.failed = String(failed);
}
