#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$root/nsh.json")
out=${1:-"$root/dist/linux-gtk"}
mkdir -p "$out"

backend_bundle=${SKANLLM_BACKEND_BUNDLE:-}
if [ -z "$backend_bundle" ] || [ ! -x "$backend_bundle/bin/skanllm" ]; then
	backend_bundle="$root/dist/backend-bundle"
	sh "$root/scripts/build_backend_bundle.sh" "${SKANLLM_BACKEND:-}" "$backend_bundle"
fi
backend_bundle=$(CDPATH= cd -- "$backend_bundle" && pwd)

cd "$root"
nsh package --target linux --out "$out"

stage="$out/skanLLM"
rm -rf "$stage/backend"
cp -a "$backend_bundle" "$stage/backend"
mv "$stage/skanLLM" "$stage/skanLLM-bin"
cat > "$stage/skanLLM" <<'EOF'
#!/bin/sh
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$(readlink -f "$0")")" && pwd)
export PATH="$here/backend/bin:$PATH"
exec "$here/skanLLM-bin" "$@"
EOF
chmod +x "$stage/skanLLM"
cp "$root/skanllm-nativeshell" "$stage/skanllm-nativeshell"
chmod +x "$stage/skanllm-nativeshell"

mkdir -p "$root/dist"
tar -C "$out" -czf "$root/dist/skanLLM-$version-linux-x86_64-gtk.tar.gz" skanLLM
printf 'Paczka Linux GTK: %s\n' "$stage"
printf 'Archiwum: %s/dist/skanLLM-%s-linux-x86_64-gtk.tar.gz\n' "$root" "$version"
printf 'Uruchomienie: %s/skanLLM/skanLLM albo %s/skanLLM/skanllm-nativeshell\n' "$out" "$out"
printf 'Menu: Name=skanLLM, Exec=skanLLM\n'
