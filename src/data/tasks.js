export const CATEGORIES = ["Wyzwanie", "Dla grupy", "Minigra", "Toast"];

const entries = [
  ["Team Lubera pije.", "Toast"],
  ["Chłopy piją.", "Toast"],
  ["Baby piją.", "Toast"],
  ["Panie Foryś piją.", "Toast"],
  ["Krupa śpiewa hymn Barcy.", "Wyzwanie"],
  ["90+ kg pije.", "Toast"],
  ["Przeczytaj na głos swoją historię wyszukiwania.", "Wyzwanie", true],
  ["Wypij shota bez rąk.", "Wyzwanie", true],
  ["Przez 10 minut mówisz wszystko na P.", "Wyzwanie"],
  ["Guess Who's Slapping", "Minigra", true],
  ["Team Iskierka pije.", "Toast"],
  ["Ubierz losowe buty.", "Wyzwanie"],
  ["Wymień wszystkie choroby Olela.", "Wyzwanie", true],
  ["Bomba ze wspólnym drinkiem.", "Minigra", true],
  ["Przelewanie wody w szklance.", "Minigra"],
  ["Narysuj se chuja na czole.", "Wyzwanie"],
  ["Lubisz w dupę, pijesz ten z prawej.", "Wyzwanie", true],
  ["Drink karty", "Minigra"],
  ["Opierdol galaretę.", "Wyzwanie"],
  ["Udawaj cegłę.", "Wyzwanie"],
];

const photoOne = [
  ["Kalambury", "Minigra"],
  ["Jesteś fotografem!", "Wyzwanie"],
  ["Karaoke", "Minigra"],
  ["Jedna tura w milczeniu.", "Wyzwanie"],
  ["Przerwa", "Dla grupy"],
  ["Gramy w kółko i krzyżyk.", "Minigra"],
  ["Gra w patrzenie.", "Minigra"],
  ["Test wiedzy gospodarzy.", "Minigra"],
  ["Gra w „Nie śmiej się”.", "Minigra"],
  ["Kamień, papier, nożyce.", "Minigra"],
  ["Jaka to melodia?", "Minigra"],
  ["Głuchy telefon", "Minigra"],
  ["Jenga time", "Minigra"],
  ["Gramy w kubeczki.", "Minigra"],
  ["Gramy w ping-pong.", "Minigra"],
  ["Piją osoby z zarostem.", "Toast"],
  ["Pije osoba, która najdalej mieszka.", "Toast"],
  ["Pije osoba urodzona w tym miesiącu.", "Toast"],
  ["Wszyscy piją.", "Toast"],
  ["Tylko ty nie pijesz.", "Toast"],
  ["Nikt nie pije.", "Toast"],
  ["Wybierasz dwie osoby, które piją razem.", "Toast"],
  ["Gramy w „Państwa, miasta”.", "Minigra"],
  ["Rozbierz się do bielizny na 10 minut albo 2 szoty.", "Wyzwanie", true],
  ["Live na Instagramie: 1 minuta.", "Wyzwanie", true],
];

const photoTwo = [
  ["Pije Seb.", "Toast"],
  ["Pije Nati.", "Toast"],
  ["Pije młoda.", "Toast"],
  ["Pije Rzeszów.", "Toast"],
  ["Pije Kraków.", "Toast"],
  ["Piją single.", "Toast"],
  ["Baba Jaga patrzy.", "Minigra"],
  ["Bitwa na psy: Wojtek vs. Ilona.", "Minigra"],
  ["Wybierz osobę, z którą nie pijesz.", "Toast"],
  ["Przedstaw ostatnią wiadomość głosową.", "Wyzwanie", true],
  ["Wypij szota bez użycia rąk.", "Wyzwanie", true],
  ["Przeczytaj na głos swoją historię wyszukiwania.", "Wyzwanie", true],
];

const sources = [
  [entries, "pytania", "p"],
  [photoOne, "6Dg5zzqY.jpg", "a"],
  [photoTwo, "rofF61oY.jpg", "b"],
];
const seen = new Set();
export const DEFAULT_TASKS = sources.flatMap(([rows, source, prefix]) =>
  rows.flatMap(([text, category, needsReview = false], index) => {
    const key = text.toLocaleLowerCase("pl").replace(/\s+/g, " ").trim();
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ id: `${prefix}-${index + 1}`, text, category, source, enabled: !needsReview, needsReview }];
  }),
);

export function validCards(cards) {
  return Array.isArray(cards) && cards.length <= 5000 &&
    new Set(cards.map(card => card?.id)).size === cards.length &&
    cards.every(card => card && typeof card.id === "string" && card.id.length > 0 &&
      typeof card.text === "string" && card.text.trim().length > 0 && card.text.length <= 500 &&
      CATEGORIES.includes(card.category) && typeof card.source === "string" &&
      typeof card.enabled === "boolean" && typeof card.needsReview === "boolean");
}
