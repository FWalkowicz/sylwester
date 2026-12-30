# Sylwestrowy Chińczyk

Imprezowa gra planszowa dla **co najmniej 2 osób**, bez sztywnego limitu 12 graczy, na jednym wspólnym ekranie. Neonowa plansza z 48 polami, kostka, własne imiona, zadania z materiałów gospodarzy, edytor kart i automatyczny zapis. To uproszczona odmiana imprezowa, nie klasyczny chińczyk z czterema pionkami.

## Uruchomienie

W terminalu otwartym w `/home/walkowiczf/repos/sylwester`:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Otwórz **http://127.0.0.1:8080** w aktualnym Chrome lub Firefox. Terminal pozostaw otwarty przez czas gry. Serwer zatrzymasz klawiszami `Ctrl+C`.

Nie potrzeba Node.js, npm, bazy danych ani instalowania bibliotek. Nie otwieraj `index.html` przez dwuklik: moduły wymagają serwera HTTP. Jeżeli port 8080 jest zajęty przez uruchomioną grę, wystarczy wejść na powyższy adres.

Internet nie jest wymagany. Telewizor może działać jako dodatkowy ekran laptopa, np. po HDMI. Przyciskiem „Pełny ekran” lub klawiszem `F11` ukryjesz interfejs przeglądarki.

## Przed imprezą

1. Otwórz „Zadania” i przejrzyj początkową talię.
2. Dodaj własne karty, popraw lokalne żarty lub wyłącz niepasujące zadania.
3. Karty z oznaczeniem „Do przeglądu” są domyślnie wyłączone. Uzgodnij je z uczestnikami, zanim je włączysz.
4. Na ekranie głównym wpisz w „Ile osób gra?” dowolną całkowitą liczbę od 2, np. 13, 14, 20 czy 30. Kliknij „Zaczynamy grę” i wpisz imiona. Liczbę możesz jeszcze zmienić w formularzu.
5. Kliknij „Rozpocznij grę”. Kolejność na liście ustala kolejność tur.

Edytor zadań jest niedostępny podczas aktywnej gry. Można go otworzyć po jej zakończeniu. Rozpoczęta partia korzysta z własnej kopii talii.

## Zmiana graczy podczas gry

Przed rzutem kliknij **„Edytuj graczy”** obok „Zakończ grę”. Możesz zmieniać imiona i wpisywać liczbę uczestników (co najmniej 2), także większą niż 12, albo usuwać konkretne osoby przyciskiem „Usuń”.

- Pozostali gracze zachowują numery pionków, kolory i pozycje. Nowi zaczynają na starcie.
- Zmniejszenie liczby w polu wyboru usuwa osoby z końca listy. Formularz pokazuje, czyj postęp zostanie usunięty.
- Usunięcie bieżącego gracza przekazuje kolej następnej pozostałej osobie.
- „Zapisz graczy” zatwierdza skład i zapisuje go na urządzeniu; „Anuluj” niczego nie zmienia.
- Najpierw zamknij zadanie lub przejdź z odpoczynku do następnej tury. Edycja nie jest dostępna w trakcie rzutu ani po zakończeniu gry.

Każdy pionek ma własny numer. Dla osób powyżej pierwszych 12 kolory są generowane automatycznie. Jeśli na jednym polu stoi wiele pionków, przewijaj jego listę; pionek bieżącej osoby znajduje się na początku. Przy bardzo dużych grupach czas tury i wydajność zależą od liczby uczestników oraz urządzenia.

## Zasady

- Każdy zaczyna z jednym pionkiem na starcie. Nie trzeba wyrzucić szóstki.
- Aplikacja losuje wynik 1–6 i automatycznie przesuwa pionek.
- Pola zadania i niespodzianki losują kartę; odpoczynek oddaje turę kolejnej osobie.
- „Wykonane” i „Pomiń” jednakowo kończą turę. Pominięcie nie powoduje kary.
- Nie ma zbijania ani dodatkowego rzutu po szóstce.
- Wygrywa pierwszy uczestnik, który dotrze do mety lub ją przekroczy.
- Karty nie powtarzają się do wyczerpania talii. Potem następuje ponowne tasowanie.

Zabawy i polecenia z kart wykonujecie poza aplikacją; program nie mierzy ich czasu ani nie ocenia wyniku. Każdy uczestniczy dobrowolnie. Alkohol jest opcjonalny, toasty mogą być bezalkoholowe.

## Zapis i prywatność

Stan gry i edytowana talia zapisują się w `localStorage` tej przeglądarki. Po odświeżeniu kliknij „Wznów grę”. Zachowuje się również aktualnie otwarta karta zadania.

- Korzystaj zawsze z tego samego adresu, portu i profilu przeglądarki. `localhost` i `127.0.0.1` mają oddzielne zapisy.
- Usunięcie danych witryny usuwa zapis; tryb prywatny może nie zachować go po zamknięciu.
- Błąd pamięci wyświetla ostrzeżenie, ale pozwala kontynuować grę w pamięci.
- Używaj jednej aktywnej karty gry. Zmiana zapisu w innej karcie wstrzymuje sterowanie.
- Dopóki nie udostępnisz talii, gra nie wysyła danych do usług zewnętrznych. Wspólna talia wysyła do Firebase wyłącznie karty zadań. Gra nie odczytuje historii przeglądarki ani nie publikuje treści.
- Serwer nasłuchuje tylko na lokalnym komputerze. Nie jest to gra sieciowa.

Źródła i pominięcia podczas transkrypcji opisano w [docs/materialy.md](docs/materialy.md). Oryginały `pytania` i oba zdjęcia pozostają bez zmian.

## GitHub Pages

Gra działa na GitHub Pages jako statyczna strona. Nie wymaga Node.js, Pythona na serwerze ani budowania aplikacji.

1. Utwórz na GitHub publiczne repozytorium, np. `sylwester`.
2. Wgraj do katalogu głównego repozytorium `index.html`, `styles.css` oraz cały folder `src` z podfolderem `data`. Możesz użyć „Add file → Upload files”, zachowując strukturę katalogów.
3. Wejdź w „Settings → Pages”.
4. W „Build and deployment” wybierz „Source: Deploy from a branch”.
5. Wybierz gałąź z plikami, zwykle `main`, oraz folder `/(root)`, następnie „Save”.
6. Po zakończeniu publikacji otwórz adres wskazany w panelu Pages, zwykle `https://TWOJ-LOGIN.github.io/sylwester/`.

Ścieżki aplikacji są względne, więc działają również pod nazwą repozytorium. Python jest potrzebny wyłącznie do uruchomienia lokalnego, nie do wersji na Pages.

**Prywatność:** strona i początkowa talia `src/data/tasks.js` będą publiczne. Przed publikacją przejrzyj nazwy i treści kart; wyłączenie karty nie ukrywa jej treści przed osobą przeglądającą kod. Do działania nie są potrzebne oryginalne zdjęcia, plik `pytania`, katalog `.trae`, `.vercel`, testy ani konfiguracja Vercel. Nie wgrywaj ich do publicznego repozytorium, jeśli nie chcesz ich udostępniać.

Imiona wpisane w grze i postęp pozostają w pamięci przeglądarki użytkownika. Zmiany z edytora również, chyba że włączysz wspólną talię (niżej). Zapis z lokalnego adresu lub Vercel nie przeniesie się automatycznie na adres Pages. Hosting nie dodaje rozgrywki sieciowej, nadal gracie na jednym ekranie.

## Wspólna talia na wielu urządzeniach

Opcjonalnie zadania można edytować razem, na żywo, z wielu urządzeń. Dane trzyma Firebase Realtime Database.

1. Na https://console.firebase.google.com utwórz projekt, a w nim „Realtime Database” w trybie „locked mode”.
2. W zakładce „Rules” wklej zawartość `database.rules.json` i kliknij „Publish”.
3. Adres bazy wpisz w `src/config.js` i opublikuj stronę.
4. W aplikacji otwórz „Zadania → Udostępnij talię” i roześlij link.

- Każdy, kto ma link, może dodawać, zmieniać i usuwać karty. Nie wrzucaj linku do publicznego repozytorium.
- Synchronizują się tylko zadania. Rozpoczęta gra korzysta z kopii talii, więc zmiany działają od następnej partii.
- Gdy dwie osoby zmienią tę samą kartę, wygrywa ostatni zapis. Zmiany różnych kart się nie nadpisują.
- Bez internetu działa ostatnia wczytana talia, a zmiany wysyłają się po odzyskaniu połączenia.
- „Odłącz” przywraca na urządzeniu jego własną talię. Wspólna pozostaje w bazie; usuniesz ją w konsoli Firebase.

## Testy

Po uruchomieniu serwera wejdź na:

**http://127.0.0.1:8080/tests/**: 32 testy reguł, edycji uczestników, talii, walidacji, zapisu i synchronizacji.

Testy interfejsu wykonuj wyłącznie w oddzielnym profilu testowym. Tymczasowo zastępują lokalną talię i grę, a po zakończeniu przywracają poprzednie wartości. Nie uruchamiaj ich obok własnej rozgrywki:

```bash
google-chrome --headless --no-sandbox --disable-gpu \
  --disable-background-networking --disable-component-update --no-first-run \
  --user-data-dir="$(mktemp -d /tmp/sylwester-tests-XXXXXX)" \
  --virtual-time-budget=15000 --dump-dom \
  http://127.0.0.1:8080/tests/ui.html
```

Oczekiwany wynik w wypisanym dokumencie: `17/17 testów UI zaliczonych. Błędy: 0.` Parametr `--no-sandbox` służy wyłącznie do lokalnego testu tej aplikacji w środowisku automatyzacji; nie używaj go do zwykłego przeglądania internetu.

Zestaw UI sprawdza pełną partię, rewanż, zapis otwartego zadania, edytor, bezpieczne wyświetlanie tekstu, blokadę podwójnego rzutu, ręczny wybór grup 13, 14 i 30 osób, edycję większego składu oraz wymiary 1920×1080, 1366×768 i 390×844. Testy reguł obejmują również 100 graczy.
