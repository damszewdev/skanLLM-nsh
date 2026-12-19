# skanLLM NativeShell

NativeShell (NSH) desktop frontend for the minimal `skanllm` backend CLI. It
keeps the menu display name **skanLLM** and calls the backend instead of
embedding OCR logic. The backend lives in the separate repository
[`damszewdev/skanllm`](https://github.com/damszewdev/skanllm); the Qt frontend
is [`damszewdev/skanllm-qt`](https://github.com/damszewdev/skanllm-qt).

```bash
# backend on PATH (sibling checkout or git install)
pip install "skanllm[pdf] @ git+https://github.com/damszewdev/skanllm.git"

# from this repository root
nsh check
nsh test
nsh run
sh scripts/package.sh          # -> dist/nativeshell/skanLLM
```

The packaged executable is `skanLLM` and the generated desktop entry uses the
display name `skanLLM` (`Exec=skanLLM`); the backend CLI command is `skanllm`
and the Qt command is `skanllm-qt`. The repository wrapper
`skanllm-nativeshell` runs the packaged `skanLLM` when present or falls back to
`nsh run` in development. File pickers use `zenity` on Linux; the input and
output paths can always be typed manually.

## Licence

MIT — see [`LICENSE`](LICENSE).
