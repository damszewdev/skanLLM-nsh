#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
out=${1:-"$root/dist/nativeshell"}
mkdir -p "$out"
cd "$root"
nsh package --target linux --out "$out"
cp "$root/skanllm-nativeshell" "$out/skanLLM/skanllm-nativeshell"
chmod +x "$out/skanLLM/skanllm-nativeshell"
printf 'Paczka NativeShell: %s\n' "$out/skanLLM"
printf 'Menu: Name=skanLLM, CLI: %s/skanLLM/skanllm-nativeshell\n' "$out"
