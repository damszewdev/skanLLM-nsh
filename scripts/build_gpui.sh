#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$root/nsh.json")
out=${1:-"$root/dist/gpui"}
cd "$root"

if ! command -v skanllm >/dev/null 2>&1; then
	echo "Uwaga: polecenie 'skanllm' nie jest w PATH. Zainstaluj backend skanLLM, inaczej frontend nie uruchomi OCR." >&2
fi

nsh build --release
mkdir -p "$root/gpui/assets"
cp "$root/.nsh/out/bundle.js" "$root/gpui/assets/bundle.js"
cp "$root/.nsh/out/capabilities.json" "$root/gpui/assets/capabilities.json"
python3 - "$root/nsh.json" "$root/gpui/assets/window.json" <<'PY'
import json
import sys
from pathlib import Path
source, target = Path(sys.argv[1]), Path(sys.argv[2])
data = json.loads(source.read_text(encoding="utf-8"))
target.write_text(json.dumps(data.get("window", {}), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
PY

RUST_FONTCONFIG_DLOPEN=1 cargo build --release --manifest-path "$root/gpui/Cargo.toml"
binary="$root/gpui/target/release/skanllm-nativeshell-gpui"
stage="$out/skanLLM"
rm -rf "$stage"
mkdir -p "$stage"
cp "$binary" "$stage/skanLLM"
cp "$root/icon.png" "$stage/com.skanllm.nativeshell.png"
cat > "$stage/com.skanllm.nativeshell.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=skanLLM
Comment=Local document OCR, AI editing and export
Exec=skanLLM
Icon=com.skanllm.nativeshell
Terminal=false
StartupWMClass=skanLLM
Categories=Utility;
EOF
cat > "$stage/README.txt" <<'EOF'
skanLLM NativeShell GPUI build

Requires:
- the skanllm backend CLI (new backend with run/info/files/metadata/session/workflow commands) on PATH
- Linux with Vulkan driver, Wayland or X11 with libxkbcommon, fontconfig

Run:
  ./skanLLM
EOF
mkdir -p "$root/dist"
tar -C "$out" -czf "$root/dist/skanLLM-$version-linux-x86_64-gpui.tar.gz" skanLLM
printf 'Paczka GPUI: %s\n' "$stage"
printf 'Archiwum: %s/dist/skanLLM-%s-linux-x86_64-gpui.tar.gz\n' "$root" "$version"
