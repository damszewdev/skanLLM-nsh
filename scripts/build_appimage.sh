#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$root/nsh.json")
out=${1:-"$root/dist/appimage"}
mkdir -p "$out"

backend_bundle=${SKANLLM_BACKEND_BUNDLE:-}
if [ -z "$backend_bundle" ] || [ ! -x "$backend_bundle/bin/skanllm" ]; then
	backend_bundle="$root/dist/backend-bundle"
	sh "$root/scripts/build_backend_bundle.sh" "${SKANLLM_BACKEND:-}" "$backend_bundle"
fi
backend_bundle=$(CDPATH= cd -- "$backend_bundle" && pwd)

if [ -n "${NSH_APPIMAGETOOL:-}" ]; then
	real_appimagetool=$NSH_APPIMAGETOOL
elif command -v appimagetool >/dev/null 2>&1; then
	real_appimagetool=$(command -v appimagetool)
else
	echo "Brak appimagetool. Pobierz appimagetool-x86_64.AppImage i ustaw NSH_APPIMAGETOOL albo dodaj go do PATH." >&2
	exit 1
fi
if [ ! -x "$real_appimagetool" ]; then
	echo "appimagetool nie jest wykonywalny: $real_appimagetool" >&2
	exit 1
fi
case "$real_appimagetool" in
	/*) ;;
	*) real_appimagetool=$(CDPATH= cd -- "$(dirname -- "$real_appimagetool")" && pwd)/$(basename -- "$real_appimagetool") ;;
esac

app_id=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["id"])' "$root/nsh.json")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT HUP INT TERM
wrapper="$work/appimagetool"
cat > "$wrapper" <<'EOF'
#!/bin/sh
set -eu
appdir=
for arg in "$@"; do
	case "$arg" in
		*.AppDir) appdir=$arg ;;
	esac
done
if [ -z "$appdir" ] || [ ! -d "$appdir" ]; then
	echo "appimagetool wrapper: nie znaleziono AppDir w argumentach" >&2
	exit 1
fi
libdir="$appdir/usr/lib/$SKANLLM_APP_ID"
if [ ! -x "$libdir/skanLLM" ]; then
	echo "appimagetool wrapper: brak $libdir/skanLLM" >&2
	exit 1
fi
rm -rf "$libdir/backend"
cp -a "$SKANLLM_BACKEND_BUNDLE" "$libdir/backend"
if [ ! -e "$libdir/skanLLM-bin" ]; then
	mv "$libdir/skanLLM" "$libdir/skanLLM-bin"
fi
cat > "$libdir/skanLLM" <<'WRAPPER'
#!/bin/sh
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$(readlink -f "$0")")" && pwd)
export PATH="$here/backend/bin:$PATH"
exec "$here/skanLLM-bin" "$@"
WRAPPER
chmod +x "$libdir/skanLLM"
exec "$SKANLLM_REAL_APPIMAGETOOL" "$@"
EOF
chmod +x "$wrapper"

cd "$root"
SKANLLM_APP_ID="$app_id" \
SKANLLM_BACKEND_BUNDLE="$backend_bundle" \
SKANLLM_REAL_APPIMAGETOOL="$real_appimagetool" \
NSH_APPIMAGETOOL="$wrapper" \
APPIMAGE_EXTRACT_AND_RUN=1 \
	nsh package --target linux --format appimage --out "$out"

source=$(find "$out" -maxdepth 1 -name '*.AppImage' -type f | head -1)
if [ -z "$source" ]; then
	echo "Nie znaleziono pliku AppImage w $out" >&2
	exit 1
fi
appdir="$out/skanLLM.AppDir"
if [ ! -x "$appdir/usr/lib/$app_id/backend/bin/skanllm" ]; then
	echo "AppImage nie zawiera backendu skanllm w $appdir" >&2
	exit 1
fi
"$appdir/usr/lib/$app_id/backend/bin/skanllm" info --json >/dev/null
mkdir -p "$root/dist"
target="$root/dist/skanLLM-$version-x86_64.AppImage"
cp "$source" "$target"
chmod +x "$target"
printf 'AppImage: %s\n' "$target"
