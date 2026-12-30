import { BOARD, COLORS, FIELD_LABELS, playerColor } from "./board.js";
import { validatePlayerCount } from "./game.js";

export function el(tag, className = "", text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
export function button(text, action, className = "button") {
  const node = el("button", className, text);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}
function playerCountInput(id, value) {
  const input = el("input", "player-count-input");
  input.id = id;
  input.type = "number";
  input.min = "2";
  input.step = "1";
  input.required = true;
  input.inputMode = "numeric";
  input.value = String(value);
  input.addEventListener("input", () => input.setCustomValidity(""));
  return input;
}
function readPlayerCount(input) {
  input.setCustomValidity("");
  try {
    return validatePlayerCount(input.valueAsNumber);
  } catch (error) {
    input.setCustomValidity(error.message);
    input.reportValidity();
    return null;
  }
}
export function icon(name, className = "") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", `icon ${className}`);
  const paths = {
    star: "M12 2l2.8 6.3L22 9l-5.4 4.8 1.6 7.2L12 17.2 5.8 21l1.6-7.2L2 9l7.2-.7Z",
    spark: "M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z",
    flag: "M5 21V3m0 0c5-4 9 4 15 0v10c-6 4-10-4-15 0",
    cup: "M8 3h8v8a4 4 0 0 1-8 0V3Zm0 2H4v4a4 4 0 0 0 4 4m8-8h4v4a4 4 0 0 1-4 4m-4 2v5m-4 1h8",
    card: "M5 4h14v16H5Z M9 9h6 M9 13h6 M9 17h3",
    rest: "M5 9h12v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9Zm12 1h2a3 3 0 0 1 0 6h-2M8 3v3m5-3v3",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    people: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10v-2a7 7 0 0 1 14 0v2m1-17a4 4 0 0 1 0 7m2 3a6 6 0 0 1 3 5v2",
    check: "m5 12 4 4L19 6",
    expand: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
    dice: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01",
  };
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", paths[name] || paths.spark);
  svg.append(path);
  return svg;
}
export function withIcon(text, name, action, className = "button") {
  const node = button("", action, className);
  node.append(icon(name), el("span", "", text));
  return node;
}
export function heading(kicker, title, subtitle) {
  const box = el("div", "page-heading");
  box.append(el("p", "eyebrow", kicker), el("h1", "", title));
  if (subtitle) box.append(el("p", "muted", subtitle));
  return box;
}
export function token(player, active = false) {
  const node = el("span", `token${active ? " active-token" : ""}`, String(player.marker));
  node.style.setProperty("--player", player.color);
  node.title = player.name;
  node.setAttribute("aria-label", `${player.name}, pionek ${player.marker}`);
  return node;
}
export function boardView(players = [], activeId = null, preview = false) {
  const scroll = el("div", `board-scroll${preview ? " preview-scroll" : ""}`);
  if (!preview) {
    scroll.tabIndex = 0;
    scroll.setAttribute("aria-label", "Plansza. Na małym ekranie przewijaj w poziomie.");
  }
  const board = el("div", `board${preview ? " preview-board" : ""}`);
  board.setAttribute("aria-label", "Trasa od startu do mety");
  for (const field of BOARD) {
    const tile = el("div", `tile tile-${field.type}`);
    tile.style.gridColumn = String(field.column + 1);
    tile.style.gridRow = String(field.row + 1);
    tile.dataset.position = field.position;
    const top = el("div", "tile-top");
    top.append(el("span", "", field.type === "start" ? "START" : field.type === "finish" ? "META" : String(field.position).padStart(2, "0")),
      el("span", "direction", field.direction));
    const symbol = field.type === "start" ? "flag" : field.type === "finish" ? "cup" : field.type === "rest" ? "rest" : field.type === "surprise" ? "spark" : "star";
    const occupants = players.filter(player => player.position === field.position);
    tile.append(top, icon(symbol, "field-icon"));
    if (occupants.length) {
      const tokens = el("div", "tokens");
      const crowded = occupants.length > 12;
      const ordered = crowded ? [...occupants].sort((a, b) => Number(b.id === activeId) - Number(a.id === activeId)) : occupants;
      if (crowded) {
        tokens.classList.add("crowded-tokens");
        tokens.tabIndex = 0;
        tokens.setAttribute("aria-label", `${occupants.length} pionków na polu. Przewijaj, aby zobaczyć wszystkie.`);
      }
      ordered.forEach(player => tokens.append(token(player, activeId === player.id)));
      tile.append(tokens);
      tile.classList.add("occupied");
    }
    tile.setAttribute("aria-label", `${field.position === 0 ? "START" : field.position === 47 ? "META" : `Pole ${field.position}`}: ${FIELD_LABELS[field.type]}${occupants.length ? `, ${occupants.map(player => player.name).join(", ")}` : ""}`);
    board.append(tile);
  }
  scroll.append(board);
  return scroll;
}
export function legend() {
  const row = el("div", "legend");
  [["task", "star", "Zadanie"], ["surprise", "spark", "Niespodzianka"], ["rest", "rest", "Odpoczynek"]]
    .forEach(([kind, symbol, name]) => {
      const item = el("span", `legend-${kind}`);
      item.append(icon(symbol), el("span", "", name));
      row.append(item);
    });
  return row;
}
export function dice(value = 5, rolling = false) {
  const node = el("div", `dice${rolling ? " rolling" : ""}`);
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", `Kostka: ${value}`);
  const dots = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  for (let i = 1; i <= 9; i++) node.append(el("span", dots[value].includes(i) ? "pip visible" : "pip"));
  return node;
}
export function homeView(game, cards, actions) {
  const root = el("div", "home");
  const hero = el("section", "hero");
  const copy = el("div", "hero-copy");
  const badge = el("span", "pill");
  badge.append(el("span", "live-dot"), document.createTextNode("DOBRY WIECZÓR, EKIPO"));
  const title = el("h1");
  title.append(document.createTextNode("Nowy rok."), el("br"), el("span", "accent-text", "Wasze zasady."));
  copy.append(badge, title,
    el("p", "hero-description", "Jedna plansza. Cała ekipa. Rzuć kostką, odkryj zadanie i zróbcie z tej nocy historię do wspominania."));
  const playerChoice = el("div", "home-player-choice");
  const playerLabel = el("label", "", game ? "Liczba graczy w nowej grze" : "Ile osób gra?");
  playerLabel.htmlFor = "home-player-count";
  const playerCount = playerCountInput("home-player-count", game?.players.length || 4);
  playerChoice.append(playerLabel, playerCount);
  copy.append(playerChoice);
  const configure = () => {
    const count = readPlayerCount(playerCount);
    if (count !== null) actions.setup(count);
  };
  const ctas = el("div", "actions");
  ctas.append(withIcon(game ? "Wznów grę" : "Zaczynamy grę", "arrow", game ? actions.resume : configure, "button primary large"));
  ctas.append(button(game ? "Nowa gra" : "Jak gramy?", game ? configure : actions.rules, "button subtle large"));
  copy.append(ctas);
  const details = el("div", "hero-details");
  details.append(el("span", "info-label", "Od 2 graczy"),
    el("span", "divider-dot", "·"), el("span", "", "Jeden wspólny ekran"), el("span", "divider-dot", "·"), el("span", "", "Bez presji"));
  copy.append(details);
  const visual = el("div", "hero-visual");
  const previewPlayers = [0, 1, 2].map((i) => ({ id: String(i), marker: i + 1, name: `Gracz ${i + 1}`, color: COLORS[i], position: [11, 20, 27][i] }));
  const preview = el("div", "preview-frame");
  const previewTitle = el("div", "preview-heading");
  previewTitle.append(el("span", "eyebrow", "NOC PEŁNA NIESPODZIANEK"), icon("spark"));
  preview.append(previewTitle, boardView(previewPlayers, "1", true));
  const floating = el("div", "floating-dice");
  floating.append(dice(5), el("span", "dice-caption", "Twój ruch!"));
  visual.append(preview, floating, el("span", "orbit orbit-one"), el("span", "orbit orbit-two"));
  hero.append(copy, visual);
  root.append(hero);
  const sectionTop = el("div", "section-top");
  sectionTop.append(el("h2", "", "Mało zasad. Dużo wspomnień."), el("span", "muted", "Tak wygląda Wasza noc"));
  root.append(sectionTop);
  const steps = el("div", "steps");
  [
    ["01", "people", "Zbierz ekipę", "Wpisz liczbę osób: 2, 13, 14 lub więcej. Dodajcie imiona i zajmijcie miejsca przed ekranem."],
    ["02", "dice", "Rzuć i odkryj", "Kostka wyznacza drogę, a pola kryją Wasze zadania i niespodzianki."],
    ["03", "cup", "Dotrzyj do mety", "Pierwszy na mecie wygrywa. Ale najlepsze rzeczy dzieją się po drodze."],
  ].forEach(([number, symbol, titleText, description]) => {
    const card = el("article", "step-card");
    const top = el("div", "step-top");
    top.append(icon(symbol), el("span", "", number));
    card.append(top, el("h3", "", titleText), el("p", "muted", description));
    steps.append(card);
  });
  root.append(steps);
  const banner = el("div", "deck-banner");
  const text = el("div");
  const deckInfo = el("p", "muted");
  root.updateCards = next => {
    deckInfo.textContent = `${next.filter(card => card.enabled).length} aktywnych kart z Waszych materiałów. Dodaj własne albo dopracuj te, które już są.`;
  };
  root.updateCards(cards);
  text.append(el("h3", "", "Wasza impreza. Wasze zadania."), deckInfo);
  const edit = withIcon("Przejrzyj zadania", "card", actions.editor, "button subtle");
  edit.disabled = !!game && game.phase !== "finished";
  if (edit.disabled) text.append(el("p", "muted small", "Edytor będzie dostępny po zakończeniu bieżącej gry."));
  banner.append(icon("card", "banner-icon"), text, edit);
  root.append(banner);
  return root;
}
export function setupView(cards, initialNames, actions) {
  const root = el("section", "setup-page");
  root.append(heading("PRZED PIERWSZYM RZUTEM", "Kto dziś gra?", "Wpiszcie imiona. Pionki już na Was czekają."));
  const form = el("form", "panel setup-panel");
  const countRow = el("div", "section-top");
  const label = el("label", "", "Liczba graczy");
  label.htmlFor = "player-count";
  const select = playerCountInput("player-count", initialNames?.length || 4);
  const names = initialNames ? [...initialNames] : [];
  countRow.append(label, select);
  const fields = el("div", "player-fields");
  function drawFields() {
    const count = readPlayerCount(select);
    if (count === null) return false;
    while (names.length < count) names.push(`Gracz ${names.length + 1}`);
    fields.replaceChildren();
    for (let i = 0; i < count; i++) {
      const field = el("label", "player-field");
      const input = el("input");
      input.value = names[i];
      input.maxLength = 24;
      input.required = true;
      input.setAttribute("aria-label", `Imię gracza ${i + 1}`);
      input.addEventListener("input", () => { names[i] = input.value; });
      field.append(token({ marker: i + 1, color: playerColor(i + 1), name: `Gracz ${i + 1}` }), input);
      fields.append(field);
    }
    return true;
  }
  select.addEventListener("change", drawFields);
  drawFields();
  const note = el("div", "setup-note");
  const deckInfo = el("p");
  note.append(icon("card"), deckInfo);
  const error = el("p", "error");
  error.setAttribute("role", "alert");
  const controls = el("div", "actions");
  const submit = button("Rozpocznij grę →", () => {}, "button primary");
  submit.type = "submit";
  controls.append(submit, button("Wróć", actions.home, "button subtle"));
  const edit = button("Edytuj zadania", actions.editor, "button subtle");
  root.updateCards = next => {
    const activeCount = next.filter(card => card.enabled).length;
    const reviewCount = next.filter(card => card.needsReview && !card.enabled).length;
    deckInfo.textContent = `${activeCount} aktywnych kart · ${reviewCount} wyłączonych do przeglądu.`;
    submit.disabled = activeCount === 0;
    if (activeCount) edit.remove();
    else controls.append(edit);
  };
  root.updateCards(cards);
  form.append(countRow, fields, note, el("p", "muted small", "Kolejność na liście to kolejność tur. Jeden pionek na osobę, żadnego zbijania."), error, controls);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!drawFields()) return;
    try { actions.start(names.slice(0, Number(select.value))); }
    catch (problem) { error.textContent = problem.message; }
  });
  root.append(form);
  return root;
}
export function gameView(state, busy, actions) {
  const root = el("div", "game-page");
  const player = state.players[state.currentPlayerIndex];
  const top = el("div", "game-heading");
  top.append(heading(`TURA ${String(state.turnNumber).padStart(2, "0")}`, "Wszystko jest w grze.", "Rzuć kostką. Reszta to już Wasza historia."));
  const controls = el("div", "actions");
  const edit = withIcon("Edytuj graczy", "people", actions.players, "button subtle small-button");
  edit.disabled = busy || state.phase !== "awaiting-roll";
  if (edit.disabled) edit.title = "Edycja jest dostępna przed rzutem, po zakończeniu poprzedniej tury.";
  controls.append(edit, button("Zakończ grę", actions.end, "button subtle small-button"));
  top.append(controls);
  root.append(top);
  const layout = el("div", "game-layout");
  const boardPanel = el("section", "panel board-panel");
  const boardTitle = el("div", "section-top");
  boardTitle.append(el("h2", "", "Droga do nowego roku"), el("span", "muted small", "48 pól · jedna meta"));
  boardPanel.append(boardTitle, boardView(state.players, player.id), legend());
  const sidebar = el("aside", "game-sidebar");
  const turn = el("section", "panel turn-panel");
  turn.style.setProperty("--player", player.color);
  const current = el("div", "current-player");
  current.append(token(player, true), el("div", "", player.name));
  turn.append(el("p", "eyebrow", "TERAZ TWOJA KOLEJ"), current, dice(state.lastRoll || 5, busy));
  const message = busy ? "Kostka w ruchu…" : state.phase === "awaiting-next" ?
    "Pole odpoczynku. Złap oddech!" : state.lastRoll ? `Ostatni rzut: ${state.lastRoll}. Teraz Twój ruch.` : "Wielka noc zaczyna się od małego rzutu.";
  turn.append(el("p", "turn-message", message));
  const mainAction = state.phase === "awaiting-next" ?
    button("Następna tura →", actions.next, "button primary full") :
    withIcon(busy ? "Losowanie…" : "Rzuć kostką", "dice", actions.roll, "button primary full");
  mainAction.id = "turn-action";
  mainAction.disabled = busy || !["awaiting-roll", "awaiting-next"].includes(state.phase);
  turn.append(mainAction);
  const roster = el("section", "panel roster");
  roster.append(el("h2", "", `Na planszy · ${state.players.length}`));
  state.players.forEach(person => {
    const row = el("div", `roster-row${person.id === player.id ? " current" : ""}`);
    row.append(token(person), el("span", "player-name", person.name),
      el("span", "position-label", person.position === 0 ? "START" : `${person.position} / 47`));
    roster.append(row);
  });
  sidebar.append(turn, roster);
  layout.append(boardPanel, sidebar);
  root.append(layout);
  const history = el("details", "history");
  history.append(el("summary", "", "Ostatnie ruchy"));
  const list = el("ol");
  state.history.forEach(entry => list.append(el("li", "", entry)));
  history.append(list);
  root.append(history);
  return root;
}
export function endView(state, actions) {
  const root = el("section", "end-page");
  const winner = state.players.find(player => player.id === state.winnerId);
  const celebration = el("div", "celebration");
  celebration.append(icon("cup"));
  for (let i = 0; i < 24; i++) {
    const confetti = el("span", "confetti");
    confetti.style.setProperty("--x", `${(i * 37) % 100}%`);
    confetti.style.setProperty("--delay", `${(i % 6) * 0.08}s`);
    confetti.style.setProperty("--player", COLORS[i % COLORS.length]);
    celebration.append(confetti);
  }
  root.append(celebration, heading("MAMY ZWYCIĘZCĘ", `${winner.name}, to Twoja noc!`, "Meta zdobyta. Wspomnienia zostają z całą ekipą."));
  const ranks = el("div", "panel ranks");
  const sorted = [...state.players].sort((a, b) => b.position - a.position);
  sorted.forEach((player, index) => {
    const rank = sorted.findIndex(other => other.position === player.position) + 1;
    const row = el("div", "roster-row");
    row.append(el("span", "rank-number", String(rank).padStart(2, "0")), token(player),
      el("span", "player-name", player.name), el("span", "position-label", index === 0 ? "META" : `Pole ${player.position}`));
    ranks.append(row);
  });
  const controls = el("div", "actions centered");
  controls.append(button("Zagraj ponownie →", actions.replay, "button primary"), button("Ekran startowy", actions.home, "button subtle"));
  root.append(ranks, controls);
  return root;
}

export function playersModal(state, onSave) {
  let entries = state.players.map(player => ({ id: player.id, name: player.name }));
  let modal;
  const form = el("form");
  const countRow = el("div", "section-top");
  const label = el("label", "", "Liczba graczy");
  label.htmlFor = "edit-player-count";
  const count = playerCountInput("edit-player-count", entries.length);
  countRow.append(label, count);
  const fields = el("div", "player-fields");
  const error = el("p", "error");
  error.setAttribute("role", "alert");
  const changes = el("p", "muted small");
  changes.setAttribute("role", "status");
  function draw() {
    count.value = String(entries.length);
    fields.replaceChildren();
    entries.forEach((entry, index) => {
      const row = el("div", "player-field");
      const input = el("input");
      input.value = entry.name;
      input.required = true;
      input.maxLength = 24;
      input.setAttribute("aria-label", `Imię gracza ${index + 1}`);
      input.addEventListener("input", () => { entry.name = input.value; });
      const remove = button("Usuń", () => {
        entries.splice(index, 1);
        draw();
        fields.querySelectorAll("input")[Math.min(index, entries.length - 1)]?.focus();
      }, "button subtle small-button");
      remove.disabled = entries.length <= 2;
      remove.setAttribute("aria-label", `Usuń gracza ${index + 1}`);
      const original = state.players.find(player => player.id === entry.id);
      row.append(original ? token(original) : el("span", "new-player-marker", "+"), input, remove);
      fields.append(row);
    });
    const removed = state.players.filter(player => !entries.some(entry => entry.id === player.id));
    changes.textContent = removed.length ? `Po zapisaniu usuniemy graczy i ich postęp: ${removed.map(player => player.name).join(", ")}.` : "";
  }
  function resizeEntries() {
    const size = readPlayerCount(count);
    if (size === null) return false;
    entries = entries.slice(0, size);
    const usedNames = new Set(entries.map(entry => entry.name.trim().toLocaleLowerCase("pl")));
    let number = 1;
    while (entries.length < size) {
      while (usedNames.has(`gracz ${number}`)) number++;
      entries.push({ id: null, name: `Gracz ${number}` });
      usedNames.add(`gracz ${number}`);
    }
    draw();
    return true;
  }
  count.addEventListener("change", resizeEntries);
  const controls = el("div", "actions");
  const submit = button("Zapisz graczy", () => {}, "button primary");
  submit.type = "submit";
  controls.append(submit, button("Anuluj", () => modal.close(), "button subtle"));
  form.append(countRow,
    el("p", "muted small", "Pozostali zachowają pionki i pozycje. Nowi gracze zaczną na starcie. Zmniejszenie liczby usuwa osoby z końca listy; przyciskiem „Usuń” wybierzesz konkretną osobę."),
    fields, changes, error, controls);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!resizeEntries()) return;
    try { onSave(entries); }
    catch (problem) { error.textContent = problem.message; }
  });
  draw();
  modal = openModal("Edytuj graczy", form, el("div"), () => modal.close(), "players-modal");
}

export function openModal(title, content, controls, onCancel, className = "") {
  const previous = document.activeElement;
  const dialog = el("dialog", `modal ${className}`);
  const titleNode = el("h2", "", title);
  titleNode.id = "modal-title";
  dialog.setAttribute("aria-labelledby", titleNode.id);
  dialog.append(titleNode, content, controls);
  dialog.addEventListener("cancel", event => { event.preventDefault(); onCancel(); });
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (document.querySelector("dialog[open]")) return;
    if (previous?.isConnected) previous.focus();
    else (document.querySelector("#turn-action") || document.querySelector("h1"))?.focus();
  });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

export function rulesModal() {
  const body = el("div", "rules-body");
  const list = el("ol");
  [
    "Każdy ma jeden pionek. Wszyscy zaczynają na starcie.",
    "Rzuć kostką i przesuń się o wynik. Ruch wykonuje aplikacja.",
    "Zadanie lub niespodzianka odkrywa kartę. Wykonaj ją albo pomiń bez kary.",
    "Na polu odpoczynku po prostu oddajesz kolej następnej osobie.",
    "Nie ma zbijania ani dodatkowego rzutu po szóstce.",
    "Pierwszy na mecie wygrywa. Nie potrzebujesz dokładnego wyniku.",
  ].forEach(text => list.append(el("li", "", text)));
  body.append(list, el("p", "muted", "Zabawy z kart odbywają się poza aplikacją. Sami ustalacie ich szczegóły. Udział jest dobrowolny, a toasty mogą być bezalkoholowe."));
  const controls = el("div", "actions");
  let modal;
  controls.append(button("Wszystko jasne", () => modal.close(), "button primary"));
  modal = openModal("Proste zasady, dobra noc.", body, controls, () => modal.close());
}
