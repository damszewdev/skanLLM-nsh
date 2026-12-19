# skanLLM — frontend NativeShell

Pełny port frontendu Qt do NativeShell (NSH) dla minimalnego backendu
`skanllm`. Nazwa w menu programów to **skanLLM**; aplikacja steruje OCR,
redakcją, eksportem, modelami, sesjami i odzyskiwaniem przez CLI backendu,
bez wbudowywania Pythona ani PySide6.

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
- Host deweloperski GPUI i paczka Linux GTK używają tej samej aplikacji TSX.

## Wymagania

- Backend Pythona z poleceniem `skanllm` w `PATH` (nowe CLI z `run`, `info`,
  `files`, `metadata`, `session`, `workflow`):

```bash
git clone https://github.com/damszewdev/skanllm.git
cd skanllm
python3 -m venv .venv
.venv/bin/pip install -e '.[pdf]'
export PATH="$PWD/.venv/bin:$PATH"
```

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
`gpui-fast`):

```bash
sh scripts/build_gpui.sh
# wynik: dist/skanLLM-<wersja>-linux-x86_64-gpui.tar.gz
```

`nsh package --target gpui` jest odrzucane przez NSH; wrapper jest
dystrybuowalną aplikacją GPUI. Wymaga Vulkan, Wayland/X11 z libxkbcommon oraz
fontconfig.

## Build Linux GTK

```bash
sh scripts/build_linux_gtk.sh
# wynik: dist/linux-gtk/skanLLM/ (katalog + tar.gz)
```

Skrypt uruchamia `nsh package --target linux`, kopiuje wrapper
`skanllm-nativeshell` i tworzy
`dist/skanLLM-<wersja>-linux-x86_64-gtk.tar.gz`. Wpis w menu ma `Name=skanLLM`
oraz `Exec=skanLLM`. Spakowana aplikacja wymaga polecenia `skanllm` w `PATH`.

Build AppImage (wymaga `appimagetool` w `PATH` albo `NSH_APPIMAGETOOL`):

```bash
sh scripts/build_appimage.sh
# wynik: dist/skanLLM-<wersja>-x86_64.AppImage
```

Workflow GitHub Actions [`.github/workflows/appimage.yml`](.github/workflows/appimage.yml)
buduje AppImage przy push/PR; workflow wydania dołącza go do wydań `v*`.
Podobnie jak paczka GTK, AppImage korzysta z systemowego GTK 4/WebKitGTK i
wymaga polecenia `skanllm` w `PATH`.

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
