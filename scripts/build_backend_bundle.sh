#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
backend=${1:-${SKANLLM_BACKEND:-}}
if [ -z "$backend" ]; then
	for candidate in "$root/backend" "$root/../skanLLM" "$root/../skanllm" "$root/backend-src"; do
		if [ -f "$candidate/pyproject.toml" ] && grep -q '^name = "skanllm"' "$candidate/pyproject.toml"; then
			backend=$candidate
			break
		fi
	done
fi
if [ -z "$backend" ] || [ ! -f "$backend/pyproject.toml" ]; then
	echo "Nie znaleziono repozytorium backendu skanllm. Podaj ścieżkę: scripts/build_backend_bundle.sh <backend> [out]" >&2
	exit 1
fi
backend=$(CDPATH= cd -- "$backend" && pwd)
out=${2:-"$root/dist/backend-bundle"}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT HUP INT TERM
mkdir -p "$work/downloads" "$work/extract"

python_version="3.12.16+20261215"
python_archive="cpython-$python_version-x86_64-unknown-linux-gnu-install_only.tar.gz"
python_sha="bcf13b51a5db1de95ae4e72498c0d46f14dd79a7fee55b58cb7f4166687b9093"
python_url="https://github.com/astral-sh/python-build-standalone/releases/download/20261215/$python_archive"

pandoc_version="3.15"
pandoc_archive="pandoc-$pandoc_version-linux-amd64.tar.gz"
pandoc_sha="b1b952cf00581713d9141f571b1855bc40fc766061ea97e51bba6f48efa0ddac"
pandoc_url="https://github.com/jgm/pandoc/releases/download/$pandoc_version/$pandoc_archive"

caesium_version="1.5.0"
caesium_archive="caesiumclt-v$caesium_version-x86_64-unknown-linux-musl.tar.gz"
caesium_sha="215a9e9ecde54d1ca5701ee0299d0916aa0a153b8ecd63ca0e832c8efdca2cd5"
caesium_url="https://github.com/Lymphatus/caesium-clt/releases/download/v$caesium_version/$caesium_archive"

fetch() {
	url=$1
	target=$2
	sha=$3
	curl -fsSL "$url" -o "$target"
	printf '%s  %s\n' "$sha" "$target" | sha256sum -c -
}

fetch "$python_url" "$work/downloads/$python_archive" "$python_sha"
fetch "$pandoc_url" "$work/downloads/$pandoc_archive" "$pandoc_sha"
fetch "$caesium_url" "$work/downloads/$caesium_archive" "$caesium_sha"

tar -xzf "$work/downloads/$python_archive" -C "$work/extract"
tar -xzf "$work/downloads/$pandoc_archive" -C "$work/extract"
tar -xzf "$work/downloads/$caesium_archive" -C "$work/extract"

rm -rf "$out"
mkdir -p "$out/bin" "$out/lib"
mv "$work/extract/python" "$out/python"
cp "$work/extract/pandoc-$pandoc_version/bin/pandoc" "$out/bin/pandoc"
cp "$work/extract/caesiumclt-v$caesium_version-x86_64-unknown-linux-musl/caesiumclt" "$out/bin/caesiumclt"
chmod +x "$out/bin/pandoc" "$out/bin/caesiumclt"

"$out/python/bin/python3" -m pip install --no-cache-dir --disable-pip-version-check \
	--no-warn-script-location "$backend[pdf]"

ort_source=$(find "$out/python/lib/python3.12/site-packages/onnxruntime/capi" -maxdepth 1 -name 'libonnxruntime.so*' -type f | head -1)
if [ -z "$ort_source" ]; then
	echo "Nie znaleziono libonnxruntime.so w pakiecie onnxruntime." >&2
	exit 1
fi
mkdir -p "$out/python/lib/python3.12/site-packages/_ort/lib"
cp "$ort_source" "$out/python/lib/python3.12/site-packages/_ort/lib/"
ln -sf "$(basename "$ort_source")" "$out/python/lib/python3.12/site-packages/_ort/lib/libonnxruntime.so"

for tool in ddjvu djvused; do
	if command -v "$tool" >/dev/null 2>&1; then
		source=$(command -v "$tool")
		cp "$source" "$out/bin/$tool"
		chmod +x "$out/bin/$tool"
		for library in $(ldd "$source" 2>/dev/null | awk '{for (i=1;i<=NF;i++) if ($i ~ /^\//) print $i}'); do
			case "$(basename "$library")" in
				libc.so.*|libm.so.*|libpthread.so.*|libdl.so.*|librt.so.*|ld-linux*) ;;
				*)
					cp -n "$library" "$out/lib/" 2>/dev/null || true
					;;
			esac
		done
	fi
done

cat > "$out/bin/skanllm" <<'EOF'
#!/bin/sh
here=$(CDPATH= cd -- "$(dirname -- "$(readlink -f "$0")")/.." && pwd)
export PATH="$here/bin:$PATH"
export LD_LIBRARY_PATH="$here/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export SKANLLM_ONNXRUNTIME_LIB="$here/python/lib/python3.12/site-packages/_ort/lib/libonnxruntime.so"
exec "$here/python/bin/python3" -m skanllm_cli "$@"
EOF
cat > "$out/bin/skanllm-scripts" <<'EOF'
#!/bin/sh
here=$(CDPATH= cd -- "$(dirname -- "$(readlink -f "$0")")/.." && pwd)
export PATH="$here/bin:$PATH"
export LD_LIBRARY_PATH="$here/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
exec "$here/python/bin/python3" -m skanllm_scripts.cli "$@"
EOF
chmod +x "$out/bin/skanllm" "$out/bin/skanllm-scripts"

rm -rf "$out/python/lib/python3.12/test" "$out/python/include" "$out/python/share/man" "$out/python/share/doc" 2>/dev/null || true
"$out/bin/skanllm" info --json >/dev/null
printf 'Backend bundle: %s\n' "$out"
du -sh "$out"
