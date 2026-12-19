#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$root/nsh.json")
out=${1:-"$root/dist/linux-gtk"}
mkdir -p "$out"
if ! command -v skanllm >/dev/null 2>&1; then
	echo "Uwaga: polecenie 'skanllm' nie jest w PATH. Zainstaluj backend skanLLM (pip install '.[pdf]' z repozytorium skanllm), inaczej frontend nie uruchomi OCR." >&2
fi
cd "$root"
nsh package --target linux --out "$out"
cp "$root/skanllm-nativeshell" "$out/skanLLM/skanllm-nativeshell"
chmod +x "$out/skanLLM/skanllm-nativeshell"
mkdir -p "$root/dist"
tar -C "$out" -czf "$root/dist/skanLLM-$version-linux-x86_64-gtk.tar.gz" skanLLM
printf 'Paczka Linux GTK: %s\n' "$out/skanLLM"
printf 'Archiwum: %s/dist/skanLLM-%s-linux-x86_64-gtk.tar.gz\n' "$root" "$version"
printf 'Uruchomienie: %s/skanLLM/skanLLM albo %s/skanLLM/skanllm-nativeshell\n' "$out" "$out"
printf 'Menu: Name=skanLLM, Exec=skanLLM\n'
