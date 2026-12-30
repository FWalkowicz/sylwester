import { CATEGORIES, DEFAULT_TASKS, validCards } from "./data/tasks.js";
import { el, button, heading, openModal, icon } from "./views.js";

export function editorView(initialCards, onSave, onHome, { shared = () => false, sharePanel = null } = {}) {
  let cards = structuredClone(initialCards);
  const root = el("section", "editor-page");
  const top = el("div", "game-heading");
  top.append(heading("TALIA WASZEJ EKIPY", "Dobre zadania robią noc.", "Dopracuj żarty, dodaj własne wyzwania i zdecyduj, co trafia do gry."),
    button("Wróć", onHome, "button subtle"));
  root.append(top);
  if (sharePanel) root.append(sharePanel);
  const stats = el("p", "editor-stats");
  const toolbar = el("div", "editor-toolbar panel");
  const search = el("input");
  search.type = "search";
  search.placeholder = "Szukaj zadania…";
  search.setAttribute("aria-label", "Szukaj zadania");
  const category = el("select");
  category.setAttribute("aria-label", "Filtr kategorii");
  ["Wszystkie kategorie", ...CATEGORIES].forEach((name, i) => {
    const option = el("option", "", name);
    option.value = i ? name : "";
    category.append(option);
  });
  const activity = el("select");
  activity.setAttribute("aria-label", "Filtr aktywności");
  [["", "Wszystkie karty"], ["active", "Aktywne"], ["inactive", "Wyłączone"], ["review", "Do przeglądu"]]
    .forEach(([value, name]) => {
      const option = el("option", "", name);
      option.value = value;
      activity.append(option);
    });
  toolbar.append(search, category, activity, button("+ Dodaj zadanie", () => editCard(), "button primary"));
  const status = el("p", "muted small");
  status.setAttribute("role", "status");
  const list = el("div", "task-list");
  const bottom = el("div", "editor-bottom");
  bottom.append(el("p", "muted small", "Zmiany dotyczą kolejnych rozgrywek. Zadania do przeglądu są domyślnie wyłączone."),
    button("Przywróć zestaw początkowy", reset, "button subtle small-button"));
  root.append(stats, toolbar, status, list, bottom);

  function commit() {
    const saved = onSave(structuredClone(cards));
    status.textContent = shared() ? "Zapisano we wspólnej talii." : saved ? "Zapisano na tym urządzeniu." : "Zmiany są tylko w pamięci. Zapis na urządzeniu nie powiódł się.";
    draw();
  }
  function draw() {
    stats.textContent = `${cards.length} kart · ${cards.filter(card => card.enabled).length} aktywnych · ${cards.filter(card => card.needsReview && !card.enabled).length} wyłączonych do przeglądu`;
    const query = search.value.toLocaleLowerCase("pl").trim();
    const visible = cards.filter(card => card.text.toLocaleLowerCase("pl").includes(query) &&
      (!category.value || card.category === category.value) &&
      (!activity.value || (activity.value === "active" ? card.enabled : activity.value === "inactive" ? !card.enabled : card.needsReview)));
    list.replaceChildren();
    if (!visible.length) list.append(el("p", "empty-state", "Nie ma takich kart. Zmień filtry albo dodaj własne zadanie."));
    visible.forEach(card => {
      const row = el("article", `task-row panel${card.enabled ? "" : " task-disabled"}`);
      const symbol = el("div", "task-symbol");
      symbol.append(icon(card.category === "Minigra" ? "dice" : card.category === "Toast" ? "rest" : "card"));
      const copy = el("div", "task-copy");
      const tags = el("div", "task-tags");
      tags.append(el("span", "category-tag", card.category));
      if (card.needsReview) tags.append(el("span", "review-tag", "Do przeglądu"));
      copy.append(tags, el("p", "task-text", card.text), el("p", "muted small", `Źródło: ${card.source}`));
      const controls = el("div", "task-controls");
      const toggleLabel = el("label", "toggle-label");
      const toggle = el("input");
      toggle.type = "checkbox";
      toggle.checked = card.enabled;
      toggle.setAttribute("aria-label", `${card.enabled ? "Wyłącz" : "Włącz"} zadanie: ${card.text}`);
      toggle.addEventListener("change", () => {
        card.enabled = toggle.checked;
        commit();
        const index = cards.findIndex(item => item.id === card.id);
        root.querySelector(`[data-card-index="${index}"]`)?.focus();
      });
      toggle.dataset.cardIndex = String(cards.findIndex(item => item.id === card.id));
      toggleLabel.append(toggle, el("span", "", card.enabled ? "Aktywne" : "Wyłączone"));
      const remove = button("Usuń", () => removeCard(card), "button subtle small-button");
      remove.setAttribute("aria-label", `Usuń zadanie: ${card.text}`);
      controls.append(toggleLabel, button("Edytuj", () => editCard(card), "button subtle small-button"), remove);
      row.append(symbol, copy, controls);
      list.append(row);
    });
  }
  function editCard(card = null) {
    const form = el("form", "card-form");
    const textLabel = el("label", "", "Treść zadania");
    const textarea = el("textarea");
    textarea.value = card?.text || "";
    textarea.rows = 5;
    textarea.maxLength = 500;
    textarea.required = true;
    textLabel.append(textarea);
    const categoryLabel = el("label", "", "Kategoria");
    const select = el("select");
    CATEGORIES.forEach(name => {
      const option = el("option", "", name);
      option.value = name;
      select.append(option);
    });
    select.value = card?.category || CATEGORIES[0];
    categoryLabel.append(select);
    const enabledLabel = el("label", "checkbox-row");
    const enabled = el("input");
    enabled.type = "checkbox";
    enabled.checked = card?.enabled ?? true;
    enabledLabel.append(enabled, document.createTextNode("Aktywne w kolejnych grach"));
    const error = el("p", "error");
    error.setAttribute("role", "alert");
    form.append(textLabel, categoryLabel, enabledLabel);
    if (card?.needsReview) form.append(el("p", "review-note", "Ta karta wymaga uzgodnienia z uczestnikami. Jej włączenie jest dobrowolne."));
    form.append(error);
    const controls = el("div", "actions");
    const save = button("Zapisz zadanie", () => {}, "button primary");
    save.type = "submit";
    let modal;
    controls.append(save, button("Anuluj", () => modal.close(), "button subtle"));
    form.append(controls);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const updated = {
        id: card?.id || `custom-${crypto.randomUUID()}`, text: textarea.value.trim(),
        category: select.value, source: card?.source || "Własne",
        enabled: enabled.checked, needsReview: card?.needsReview || false,
      };
      if (!validCards([updated])) { error.textContent = "Wpisz treść od 1 do 500 znaków i wybierz kategorię."; return; }
      if (!card && cards.length >= 5000) { error.textContent = "Limit wynosi 5000 kart."; return; }
      // Podczas edycji ktoś inny mógł usunąć tę kartę ze wspólnej talii; zapis ją przywraca.
      if (cards.some(item => item.id === updated.id)) cards = cards.map(item => item.id === updated.id ? updated : item);
      else cards.push(updated);
      modal.close();
      commit();
    });
    modal = openModal(card ? "Edytuj zadanie" : "Wasz nowy pomysł", form, el("div"), () => modal.close());
  }
  function removeCard(card) {
    let modal;
    let deleted = false;
    const body = el("div");
    body.append(el("p", "task-text", card.text),
      el("p", "muted small", `${shared() ? "Usuniesz tę kartę u wszystkich, którzy korzystają ze wspólnej talii." : "Usuniesz tę kartę z talii zapisanej w tej przeglądarce."} Własnych zadań nie odzyskasz przez przywrócenie zestawu początkowego.`));
    const controls = el("div", "actions");
    controls.append(button("Anuluj", () => modal.close(), "button subtle"),
      button("Usuń zadanie", () => {
        if (deleted) return;
        cards = cards.filter(item => item.id !== card.id);
        deleted = true;
        commit();
        modal.close();
      }, "button primary"));
    modal = openModal("Usunąć zadanie?", body, controls, () => modal.close());
    modal.addEventListener("close", () => {
      if (deleted && !document.querySelector("dialog[open]")) search.focus();
    });
  }
  function reset() {
    let modal;
    const controls = el("div", "actions");
    controls.append(button("Przywróć", () => {
      cards = structuredClone(DEFAULT_TASKS);
      modal.close();
      commit();
    }, "button primary"), button("Anuluj", () => modal.close(), "button subtle"));
    modal = openModal("Przywrócić zestaw początkowy?", el("p", "muted", `Własne karty i zmiany zostaną usunięte ${shared() ? "u wszystkich, którzy korzystają ze wspólnej talii" : "z edytora"}. Tej operacji nie można cofnąć.`), controls, () => modal.close());
  }
  [search, category, activity].forEach(input => input.addEventListener("input", draw));
  draw();
  root.updateCards = next => {
    cards = structuredClone(next);
    draw();
  };
  return root;
}
