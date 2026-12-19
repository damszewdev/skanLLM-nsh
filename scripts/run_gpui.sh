#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
if ! command -v skanllm >/dev/null 2>&1; then
	echo "Uwaga: polecenie 'skanllm' nie jest w PATH. Zainstaluj backend skanLLM, inaczej frontend nie uruchomi OCR." >&2
fi
cd "$root"
exec nsh run --target gpui "$@"
