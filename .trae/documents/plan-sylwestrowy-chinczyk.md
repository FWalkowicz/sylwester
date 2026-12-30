# Sylwestrowy Chińczyk: projekt i plan wdrożenia

## Podsumowanie

Lokalna gra przeglądarkowa na sylwestra dla 2–12 dorosłych uczestników, obsługiwana na jednym laptopie lub wspólnym ekranie telewizora. Imprezowa odmiana gry planszowej: jeden pionek na osobę, rzut kostką, przejście po kolorowej trasie i zadania z materiałów użytkownika.

Wygląd: neonowy sylwester, ciemne granatowe tło, kolorowe pola i pionki, złote akcenty, duże napisy. Plansza rysowana w aplikacji, nie fotografia w tle. Oryginalny język zadań pozostaje; uczestnicy mogą bez kary pomijać dowolne zadanie. Alkohol nie jest warunkiem udziału.

## Analiza stanu obecnego

W `/home/walkowiczf/repos/sylwester` znajdują się tylko materiały:

- `pytania`: lista zadań imprezowych, powtarzające się wpisy i fragmenty skopiowane z rozmowy.
- `6Dg5zzqY.jpg`: fotografia dużej, kolorowej planszy z zadaniami.
- `rofF61oY.jpg`: fotografia kolejnej planszy; część napisów jest zasłonięta, ucięta lub nieczytelna.

Nie ma istniejącej aplikacji, konfiguracji ani testów, zatem wszystkie pliki implementacyjne wymienione poniżej są nowymi plikami. Materiały źródłowe pozostają niezmienione.

W środowisku dostępne są Python 3, Chrome i Firefox; polecenia `node` oraz `npm` nie są dostępne. Dla tego zakresu nie potrzeba serwera aplikacyjnego, bazy danych ani procesu budowania.

## Ustalenia i zakres

Potwierdzone przez użytkownika:

- Jeden wspólny ekran, bez osobnych telefonów.
- Wersja imprezowa, jeden pionek na osobę.
- Wybór od 2 do 12 uczestników.
- Zadania z pliku i jednoznacznie czytelnych fragmentów zdjęć.
- Oryginalny klimat językowy oraz edytor pozwalający dodawać, poprawiać i wyłączać zadania.
- Neonowa stylistyka.

Domyślne decyzje projektowe:

- Aplikacja po polsku, bez logowania, połączeń z usługami zewnętrznymi i gromadzenia danych poza przeglądarką.
- Obsługa przez prowadzącego: rzut i ruch są automatyczne, wykonanie zadania potwierdza człowiek.
- Zadania są treścią kart. Aplikacja nie ocenia odpowiedzi i nie sprawdza rzeczywistego wykonania.
- Nazwane zabawy, np. karaoke, odbywają się poza aplikacją. Nie budujemy osobnych minigier, nie prosimy o dostęp do telefonu, historii przeglądarki ani kont społecznościowych.
- Karty z poleceniami trwającymi kilka minut pozostają opisowe; aplikacja nie pilnuje równoległych efektów ani kar.
- Brak publikacji internetowej, pokoi sieciowych, dźwięków, kont, panelu serwerowego i klasycznego wariantu z czterema pionkami.
- Brak dodatkowych zdjęć, pobieranych fontów i zewnętrznych zasobów. Oprawa powstaje z HTML, CSS i SVG.

## Projekt ekranów

### 1. Ekran startowy

- Nazwa „Sylwestrowy Chińczyk”, krótki opis zasad i przycisk „Nowa gra”.
- Przycisk „Wznów grę” tylko po odnalezieniu poprawnego zapisu.
- Przycisk „Edytuj zadania”.
- Krótka informacja o dobrowolnym udziale, możliwości pomijania oraz napojach bezalkoholowych.

### 2. Przygotowanie gry

- Wybór liczby graczy 2–12.
- Lista pól na imiona z domyślnymi wartościami „Gracz 1” itd.
- Automatycznie przypisane, stałe kolory i numery pionków; numer zapewnia rozróżnienie także przy podobnych kolorach.
- Imiona po usunięciu skrajnych spacji muszą być niepuste, unikalne bez uwzględniania wielkości liter i mieć najwyżej 24 znaki.
- Kolejność tur odpowiada kolejności na liście.
- Podsumowanie liczby aktywnych kart i przycisk „Rozpocznij”.
- Brak aktywnych kart blokuje start i pokazuje odnośnik do edytora.
- Zastąpienie istniejącej rozgrywki wymaga potwierdzenia.

### 3. Plansza

- Trasa 48 pól w układzie wężykowym 8 kolumn × 6 rzędów, z numerami i kierunkiem ruchu.
- Pozycja 0: START; pozycja 47: META. W interfejsie pola opisane jako START, 1–46, META.
- Pola pośrednie powtarzają układ: zadanie, zadanie, niespodzianka, zadanie, odpoczynek, zadanie.
- Pola „zadanie” i „niespodzianka” losują kartę z tej samej talii. Niespodzianka ma inną oprawę odsłonięcia, nie dodatkową karę.
- Pole odpoczynku nie losuje zadania.
- Prawy panel na szerokim ekranie: bieżący gracz, kostka, przycisk rzutu, lista pozycji, ostatnie 10 zdarzeń.
- Pionki współdzielące pole układają się w siatkę; dla 12 graczy nadal widać ich numery. Aktywny pionek otrzymuje dodatkowy obrys.
- Przyciski „Pełny ekran”, „Zasady” i „Zakończ grę”; zakończenie wymaga potwierdzenia.
- Na małym ekranie panel znajduje się pod planszą, a sama plansza może mieć własne przewijanie poziome bez zmiany kolejności pól.

### 4. Karta zadania

- Duży modal: nazwa gracza, kategoria i pełna treść zadania.
- Przyciski „Wykonane” oraz „Pomiń”, równoważne pod względem wyniku gry.
- Odrzucenie karty nie powoduje kary, dodatkowego picia ani cofania pionka.
- Zamknięcie przez Escape działa jak „Pomiń”; kliknięcie tła nie zamyka przypadkowo karty.
- Fokus pozostaje w modalu i po zamknięciu wraca do głównego przycisku gry.

### 5. Edytor zadań

- Lista kart, wyszukiwanie, filtr kategorii i aktywności.
- Dodawanie, edycja, włączanie i wyłączanie karty.
- Kategorie opisowe: „Wyzwanie”, „Dla grupy”, „Minigra”, „Toast”.
- Widoczne źródło: plik, nazwa zdjęcia lub „Własne”.
- Zmiany zapisywane na urządzeniu; przycisk przywracania zestawu początkowego z potwierdzeniem.
- Edytor dostępny poza aktywną rozgrywką. Trwająca gra zachowuje kopię talii z momentu rozpoczęcia.

### 6. Zakończenie

- Imię zwycięzcy, krótkie konfetti i końcowe zestawienie pozycji.
- Wygrywa pierwszy gracz, który dotrze do mety lub ją przekroczy.
- Pozostali są pokazywani według przebytej drogi; równe pozycje oznaczają remis.
- Przyciski „Zagraj ponownie” z tym samym składem i „Ekran startowy”. Rewanż rozpoczyna nową grę z aktualną talią i wyzerowanymi pozycjami.

## Zasady i przebieg tury

1. Wszyscy zaczynają na START. Nie trzeba wyrzucić szóstki, aby rozpocząć.
2. Aktywny gracz wykonuje jeden rzut uczciwą kostką 1–6.
3. Przycisk zostaje zablokowany do zakończenia tury; wielokrotne kliknięcie nie może powtórzyć rzutu.
4. Pionek przesuwa się o wynik, maksymalnie na metę. Nie ma zbijania, dodatkowych tur po szóstce ani wymogu dokładnego wyniku na mecie.
5. Na polu zadania lub niespodzianki pojawia się karta. Po wykonaniu albo pominięciu kolej przechodzi na następną osobę.
6. Na odpoczynku pokazujemy komunikat i przycisk „Następna tura”.
7. Wejście na metę natychmiast kończy grę, bez kolejnego zadania.
8. Talia jest tasowana i wyczerpywana bez powtórzeń. Po jej wykorzystaniu następuje ponowne tasowanie; przy co najmniej dwóch kartach unikamy identycznej karty na granicy talii.

Animacje trwają krótko, nie blokują rozgrywki przez dłuższy czas i respektują `prefers-reduced-motion`. Nie używamy migających efektów.

## Przygotowanie materiałów

- Ręcznie przygotować zestaw danych na podstawie `pytania` i oględzin obu zdjęć.
- Usunąć duplikaty po normalizacji wielkości liter i odstępów.
- Usunąć artefakty czatu, w tym „usunął(ęła) wiadomość” oraz powtarzającą się nazwę rozmowy „Najlepsza palcówka z 5”.
- Poprawić oczywiste literówki bez zmiany sensu i bez łagodzenia dosadnego języka.
- Zachować żarty i nazwy własne z materiałów; nie zgadywać brakujących tekstów.
- Zadania wymagające przemocy, niebezpiecznego picia, nagości, ujawnienia prywatnych danych lub intymnego kontaktu oznaczyć do przeglądu i domyślnie wyłączyć. Ich treść pozostaje dostępna w edytorze.
- Dla zwykłych kart związanych z piciem stale widoczna informacja, że można wybrać napój bezalkoholowy albo pominąć.
- W edytorze przed grą pokazać liczbę kart wyłączonych do przeglądu.
- Sporządzić krótką notatkę o pominiętych nieczytelnych fragmentach i usuniętych artefaktach, bez deklarowania pełnej transkrypcji fotografii.

## Technologia, dane i zapis

HTML, CSS i JavaScript z natywnymi modułami, bez frameworka i zależności produkcyjnych. Serwowanie statyczne poleceniem `python3 -m http.server 8080 --bind 127.0.0.1` z katalogu projektu; wejście przez `http://127.0.0.1:8080`. Nie obsługujemy uruchomienia przez `file://`.

Model karty:

`{ id, text, category, source, enabled, needsReview }`

Model gracza:

`{ id, name, color, marker, position }`

Stan rozgrywki:

`{ version, players, currentPlayerIndex, phase, lastRoll, cardsSnapshot, deckOrder, deckIndex, lastCardId, pendingCardId, winnerId, turnNumber, history }`

- Fazy: `awaiting-roll`, `awaiting-task`, `awaiting-next`, `finished`.
- Logika gry działa jako czyste funkcje przejścia stanu, niezależnie od widoków.
- Losowanie wykorzystuje `crypto.getRandomValues` z odrzucaniem wartości powodujących nierównomierny rozkład; źródło losowości można podmienić w testach.
- Dwa wersjonowane klucze `localStorage`: `sylwester.cards.v1` i `sylwester.game.v1`.
- Stan po rzucie zapisujemy przed rozpoczęciem animacji. Odświeżenie odtwarza docelową pozycję i oczekującą kartę, nie przyznaje nowego rzutu.
- Zapis po utworzeniu gry, rzucie, rozliczeniu karty, przejściu tury i zwycięstwie.
- Walidacja wczytywanych danych: wersja, liczba graczy, pozycje, faza, indeksy oraz powiązania kart.
- Uszkodzony lub niezgodny zapis nie zawiesza aplikacji: komunikat i możliwość rozpoczęcia od nowa, bez automatycznego kasowania własnej talii.
- Niedostępny lub pełny `localStorage`: kontynuowanie w pamięci z widocznym ostrzeżeniem, że odświeżenie utraci zmiany.
- Obsługiwany jest jeden aktywny ekran/karta przeglądarki. Wykrycie zewnętrznej zmiany zapisu przez zdarzenie `storage` wstrzymuje sterowanie i prosi o ponowne wczytanie.
- Treści użytkownika renderowane przez `textContent`, nigdy jako HTML.

## Proponowane nowe pliki

Wszystkie ścieżki poniżej są względne wobec `/home/walkowiczf/repos/sylwester`; podział projektujemy od zera na podstawie braku istniejącego kodu.

| Plik | Odpowiedzialność |
| --- | --- |
| `index.html` | Szkielet aplikacji, metadane i podpięcie modułu startowego. |
| `styles.css` | Neonowy motyw, plansza, pionki, modale, układy ekranów i dostępność. |
| `src/main.js` | Nawigacja między ekranami, zdarzenia, integracja zapisu i animacji. |
| `src/game.js` | Reguły gry, kostka, talia, przejścia stanów, walidacja parametrów. |
| `src/board.js` | Definicja 48 pól, współrzędne wężyka i kategorie pól. |
| `src/views.js` | Renderowanie ekranów, planszy, karty i zestawienia końcowego. |
| `src/editor.js` | Edytor kart i walidacja pól: treść 1–500 znaków, dozwolona kategoria. |
| `src/storage.js` | Wersjonowanie, walidacja, odczyt, zapis i obsługa błędów pamięci. |
| `src/data/tasks.js` | Początkowa talia z identyfikatorami, źródłami i flagami przeglądu. |
| `tests/index.html` | Uruchamiany w przeglądarce raport testów, bez instalacji bibliotek. |
| `tests/game.test.js` | Testy reguł, talii, walidacji i odtwarzania stanu. |
| `tests/storage.test.js` | Testy uszkodzonego zapisu i błędów pamięci na podstawionym magazynie. |
| `docs/materialy.md` | Zasady transkrypcji, pominięcia i informacje o kartach do przeglądu. |
| `README.md` | Instrukcja uruchomienia, zasady, testy i ograniczenia lokalnego zapisu. |

## Kolejność implementacji

1. Przygotować talię oraz dokumentację transkrypcji bez zmieniania oryginałów.
2. Zbudować model planszy, reguły rozgrywki i testy czystej logiki.
3. Dodać zapis i odtwarzanie wraz z testami błędnych danych.
4. Zbudować ekran startowy, konfigurację uczestników i edytor.
5. Zbudować planszę, kostkę, karty, przejścia tur i zakończenie.
6. Dopracować wygląd na telewizorze, laptopie i mniejszym ekranie oraz obsługę klawiaturą.
7. Przeprowadzić weryfikację przeglądarkową, poprawić wykryte usterki i uzupełnić instrukcję.

## Weryfikacja i kryteria odbioru

Testy logiki:

- Akceptacja 2 i 12 graczy, odrzucenie wartości spoza zakresu oraz pustych lub powtarzających się imion.
- Rzuty zawsze 1–6; deterministyczne przypadki brzegowe przez podstawione źródło losowania.
- Poprawne przejście kolejności przez wszystkich graczy i powrót do pierwszego.
- Brak dodatkowego rzutu po szóstce, brak zbijania, blokada akcji w nieodpowiedniej fazie.
- Dojście do mety i jej przekroczenie kończy grę; brak ruchu po zwycięstwie.
- Wykonanie i pominięcie karty mają ten sam wpływ na turę.
- Odpoczynek nie dobiera karty; talia nie powtarza kart przed wyczerpaniem.
- Talia z jedną kartą działa; pusta talia blokuje rozpoczęcie.
- Zapis z oczekującą kartą i zapis zakończonej gry przywracają właściwy ekran.
- Nieprawidłowy JSON, niezgodna wersja, błędne pozycje i brakujące identyfikatory są obsługiwane.
- Awaria pamięci nie zatrzymuje gry i nie prowadzi do fałszywego komunikatu o zapisaniu.

Testy interfejsu w przeglądarce:

- Rozpoczęcie gry dla 2 oraz 12 osób, widoczne wszystkie pionki na starcie.
- Pełny przebieg: konfiguracja, rzut, zadanie, pominięcie, kolejna osoba i zwycięstwo.
- Szybkie wielokrotne kliknięcie rzutu nie przesuwa pionka więcej niż raz.
- Odświeżenie w trakcie wyświetlania zadania przywraca dokładnie tę samą kartę i gracza.
- Dodanie, edycja i wyłączenie zadania zachowują się po odświeżeniu.
- Imię lub zadanie zawierające znaczniki HTML jest wyświetlane jako tekst.
- Układy 1920×1080, 1366×768 oraz 390×844 nie zasłaniają przycisków; na małym ekranie przewijana jest plansza.
- Widoczny fokus, obsługa klawiaturą, poprawny fokus modala, brak polegania wyłącznie na kolorach.
- Obsługa ograniczonej animacji i brak błędów konsoli podczas podstawowego scenariusza.
- Gra nie wysyła żądań poza lokalny serwer i po uruchomieniu działa bez dostępu do internetu.

Nie deklarujemy określonego czasu gry: zależy od liczby uczestników i długości wykonywania zadań. Nie ma migracji danych serwerowych ani wdrożenia produkcyjnego; zapis lokalny jest wersjonowany od pierwszej wersji.

## Warunek rozpoczęcia

Ten dokument opisuje projekt do zatwierdzenia. Implementacja rozpocznie się dopiero po akceptacji użytkownika.
