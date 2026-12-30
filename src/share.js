import { el, button } from "./views.js";

const MESSAGES = {
  loading: "Wczytuję wspólną talię…",
  online: "Zmiany widzą na żywo wszyscy, którzy mają link.",
  offline: "Brak połączenia. Widzisz ostatnią znaną talię, a zmiany wyślemy po powrocie internetu.",
  missing: "Nie ma talii pod tym linkiem. Sprawdź, czy został skopiowany w całości.",
  denied: "Baza odmówiła dostępu. Sprawdź reguły w Firebase.",
};

export function shareView(sync, link, { onShare, onLeave }) {
  const root = el("section", "share-panel panel");
  let drawnCode;
  let message;
  function update() {
    if (drawnCode !== sync.code) {
      drawnCode = sync.code;
      draw();
    }
    if (sync.code) {
      message.textContent = MESSAGES[sync.status] + (sync.waiting ? ` Do wysłania: ${sync.waiting}.` : "");
    }
  }
  function draw() {
    const copy = el("div", "share-copy");
    const controls = el("div", "actions");
    message = el("p", "muted small");
    message.setAttribute("role", "status");
    if (!sync.code) {
      message.textContent = "Teraz zadania są tylko na tym urządzeniu. Udostępnij talię, a ekipa będzie ją edytować ze swoich telefonów.";
      copy.append(el("h2", "", "Edytujcie razem"), message);
      const share = button("Udostępnij talię", async () => {
        share.disabled = true;
        try { await onShare(); }
        catch {
          share.disabled = false;
          message.textContent = "Nie udało się udostępnić talii. Sprawdź internet i reguły bazy, a potem spróbuj ponownie.";
        }
      }, "button primary");
      controls.append(share);
    } else {
      const address = el("input", "share-link");
      address.readOnly = true;
      address.value = link();
      address.setAttribute("aria-label", "Link do wspólnej talii");
      address.addEventListener("focus", () => address.select());
      copy.append(el("h2", "", "Wspólna talia"), message, address);
      const copyButton = button("Kopiuj link", async () => {
        try {
          await navigator.clipboard.writeText(address.value);
          copyButton.textContent = "Skopiowano";
          setTimeout(() => { copyButton.textContent = "Kopiuj link"; }, 2000);
        } catch { address.focus(); }
      }, "button primary");
      controls.append(copyButton, button("Odłącz", onLeave, "button subtle"));
    }
    root.replaceChildren(copy, controls);
  }
  update();
  return { root, update };
}
