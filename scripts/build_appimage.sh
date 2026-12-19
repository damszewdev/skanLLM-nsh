#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$root/nsh.json")
out=${1:-"$root/dist/appimage"}
mkdir -p "$out"
if ! command -v skanllm >/dev/null 2>&1; then
	echo "Uwaga: polecenie 'skanllm' nie jest w PATH. Zainstaluj backend skanLLM, inaczej frontend nie uruchomi OCR." >&2
fi
if [ -z "${NSH_APPIMAGETOOL:-}" ] && ! command -v appimagetool >/dev/null 2>&1; then
	echo "Brak appimagetool. Pobierz appimagetool-x86_64.AppImage i ustaw NSH_APPIMAGETOOL albo dodaj go do PATH." >&2
	exit 1
fi
cd "$root"
APPIMAGE_EXTRACT_AND_RUN=1 nsh package --target linux --format appimage --out "$out"
source=$(find "$out" -maxdepth 1 -name '*.AppImage' -type f | head -1)
if [ -z "$source" ]; then
	echo "Nie znaleziono pliku AppImage w $out" >&2
	exit 1
fi
mkdir -p "$root/dist"
target="$root/dist/skanLLM-$version-x86_64.AppImage"
cp "$source" "$target"
chmod +x "$target"
printf 'AppImage: %s\n' "$target"
