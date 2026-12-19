# skanLLM — frontend NativeShell

Pełny port frontendu Qt do NativeShell (NSH) dla minimalnego backendu
`skanllm`. Nazwa w menu programów to **skanLLM**; aplikacja steruje OCR,
redakcją, eksportem, modelami, sesjami i odzyskiwaniem przez CLI backendu.
Wydania (Linux GTK, AppImage i GPUI) zawierają backend, jego runtime Pythona
oraz narzędzia pomocnicze, więc każda paczka jest jedną kompletną aplikacją.

Backend: [`damszewdev/skanllm`](https://github.com/damszewdev/skanllm)
Frontend Qt: [`damszewdev/skanllm-qt`](https://github.com/damszewdev/skanllm-qt)

## Funkcje

- Layout Qt odtworzony w NSH: nagłówek z marką, krokami workflow, chipem
  aktywnego modelu i ustawieniami; dwie kolumny (`3:2`, prawa maks. 820 px);
  lewy scroll z zakładkami wejścia (OCR / gotowy OCR / sesja), formularzem
  eksportu i przypiętym paskiem akcji; prawy panel postępu i wyniku.
- Pełny workflow: pełny przebieg (OCR/import → redakcja AI → eksport), etapy
  OCR/import, redakcja, ponowny eksport w innym formacie, pauza/wznowienie,
  checkpointy i odzyskiwanie po awarii, wznowienie/odzyskanie/archiwizacja/
  odrzucenie sesji OCR.
- Dialogi: kreator pierwszego uruchomienia z rekomendacjami sprzętowymi,
  ustawienia, szczegółowe poprawki po OCR, metadane dokumentu (także okładka
  z pliku/URL), menedżer modeli z pobieraniem/usuwaniem i potwierdzeniami
  licencji, dialogi potwierdzeń/alertów.
- Wybór plików/folderów przez `zenity`/`kdialog`, przeciąganie i upuszczanie,
  wielokrotny wybór, automatyczna nazwa/metadane dla jednego wejścia, postęp/
  kolejka/ETA, metryki prędkości, powiadomienia, kopiowanie wyniku, otwieranie
  pliku/folderu, akcje po zakończeniu, skróty (`Ctrl+O`, `Ctrl+Enter`,
  `Ctrl+,`), katalogi polski/angielski z natychmiastową zmianą języka,
  trwałe ustawienia w NSH `Storage`.
- Wykrywanie motywu systemowego z paletami jasną/ciemną oraz zapisywanym
  wyborem motywu Systemowy/Jasny/Ciemny w Ustawieniach.
- Host deweloperski GPUI i paczka Linux GTK używają tej samej aplikacji TSX.

## Wymagania

- Do pracy nad źródłami (`nsh run`, `nsh test`): backend Pythona z poleceniem
  `skanllm` w `PATH` (nowe CLI z `run`, `info`, `files`, `metadata`, `session`,
  `workflow`):

```bash
git clone https://github.com/damszewdev/skanllm.git
cd skanllm
python3 -m venv .venv
.venv/bin/pip install -e '.[pdf]'
export PATH="$PWD/.venv/bin:$PATH"
```

- Do budowy paczek: repozytorium backendu (sąsiad `../skanllm` lub
  `../skanLLM`, katalog `backend/` albo `SKANLLM_BACKEND=/ścieżka/do/skanllm`).
  `scripts/build_backend_bundle.sh` buduje dołączony backend (runtime Pythona,
  CLI `skanllm`, Pandoc, CaesiumCLT i narzędzia DjVuLibre); uruchomiona paczka
  nie wymaga `skanllm` w systemowym `PATH`. Gotowy bundle można podać przez
  `SKANLLM_BACKEND_BUNDLE=/ścieżka/do/backend-bundle`.
- Linux: `zenity` lub `kdialog` do wyboru plików, `xdg-open` do otwierania
  plików/folderów, `notify-send` lub powiadomienia NSH.
- Host GPUI na Linuxie wymaga sterownika Vulkan (oraz X11/Wayland z
  `libxkbcommon`); paczka GTK wymaga GTK 4.14+ (gotowy runtime NSH).

## GPUI

```bash
nsh check
nsh test
sh scripts/run_gpui.sh        # nsh run --target gpui
# albo
nsh run --target gpui --background
```

`nsh run --target gpui` to host deweloperski GPUI. Samodzielny build GPUI
osadza bundle NSH w wrapperze Rust w `gpui/` (`nsh-platform-gpui`,
`gpui-fast`) i dołącza backend:

```bash
sh scripts/build_gpui.sh
# wynik: dist/skanLLM-<wersja>-linux-x86_64-gpui.tar.gz
```

`nsh package --target gpui` jest odrzucane przez NSH; wrapper jest
dystrybuowalną aplikacją GPUI. Archiwum jest samowystarczalne (nie wymaga
osobnej instalacji `skanllm`) i wymaga Vulkan, Wayland/X11 z libxkbcommon oraz
fontconfig.

## Build Linux GTK

```bash
sh scripts/build_linux_gtk.sh
# wynik: dist/linux-gtk/skanLLM/ (katalog + tar.gz)
```

Skrypt buduje bundle backendu przez `scripts/build_backend_bundle.sh`,
uruchamia `nsh package --target linux`, dodaje `backend/` i wrapper, kopiuje
wrapper `skanllm-nativeshell` i tworzy
`dist/skanLLM-<wersja>-linux-x86_64-gtk.tar.gz`. Wpis w menu ma `Name=skanLLM`
oraz `Exec=skanLLM`; `skanLLM` to launcher ustawiający `PATH` na dołączony
backend. Paczka jest samowystarczalna (CLI backendu, runtime Pythona, Pandoc,
CaesiumCLT, narzędzia DjVuLibre) i nie wymaga osobnej instalacji `skanllm`.

Build AppImage (wymaga `appimagetool` w `PATH` albo `NSH_APPIMAGETOOL`):

```bash
sh scripts/build_appimage.sh
# wynik: dist/skanLLM-<wersja>-x86_64.AppImage
```

`build_appimage.sh` buduje ten sam bundle backendu, wstrzykuje go do AppDir
NSH przed uruchomieniem `appimagetool` i sprawdza dołączone `skanllm info
--json`. AppImage jest samowystarczalny i podobnie jak paczka GTK korzysta z
systemowego GTK 4/WebKitGTK.

Workflow GitHub Actions [`.github/workflows/appimage.yml`](.github/workflows/appimage.yml)
pobiera backend z `damszewdev/skanllm` i buduje AppImage przy push/PR;
workflow wydania dołącza samowystarczalne paczki GTK, AppImage i GPUI do
wydań `v*`.

## Testy

```bash
nsh check
nsh test
# opcjonalny test integracyjny na hoście Linux z prawdziwym backendem:
PATH="$PWD/../skanllm/.venv/bin:$PATH" nsh test --target linux
```

## Układ

```text
App.tsx             punkt wejścia montujący src/App.tsx
src/App.tsx         stan okna, layout, workflow i obsługa postępu
src/api.ts          most do CLI skanllm, procesy, pickery, powiadomienia
src/dialogs.tsx     dialogi metadanych, poprawek, ustawień, modeli, setupu, potwierdzeń
src/ui.tsx          prymitywy UI w stylu Qt (przyciski, pola, grupy, listy)
src/settings.ts     zapis ustawień, wartości domyślne, podsumowania, formatowanie
src/i18n.ts         tłumacz polski/angielski i wykrywanie języka systemu
src/locales.ts      wygenerowane katalogi pl/en zgodne z skanllm_core
src/types.ts        wspólne typy
nsh.json            metadane aplikacji, okno, motyw i uprawnienia
```

## Licencja

MIT — zobacz [`LICENSE`](LICENSE).
