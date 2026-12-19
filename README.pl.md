# skanLLM — frontend NativeShell

Desktopowy frontend NativeShell (NSH) dla minimalnego backendu `skanllm`. Nazwa
w menu programów to **skanLLM**; aplikacja wywołuje backend zamiast wbudowywać
logikę OCR. Backend mieszka w osobnym repozytorium
[`damszewdev/skanllm`](https://github.com/damszewdev/skanllm), a frontend Qt w
[`damszewdev/skanllm-qt`](https://github.com/damszewdev/skanllm-qt).

```bash
# backend na PATH (sąsiedni checkout albo instalacja z gita)
pip install "skanllm[pdf] @ git+https://github.com/damszewdev/skanllm.git"

# w katalogu tego repozytorium
nsh check
nsh test
nsh run
sh scripts/package.sh          # -> dist/nativeshell/skanLLM
```

Spakowany plik to `skanLLM`, a wpis w menu ma nazwę `skanLLM`
(`Exec=skanLLM`); polecenie backendu to `skanllm`, a frontendu Qt
`skanllm-qt`. Skrypt `skanllm-nativeshell` uruchamia spakowany `skanLLM`, jeśli
jest obecny, albo wraca do `nsh run` w trybie deweloperskim. Wybór plików na
Linuksie używa `zenity`; ścieżki wejścia i wyjścia można zawsze wpisać ręcznie.

## Licencja

MIT — zobacz [`LICENSE`](LICENSE).
