# skanLLM NativeShell

Full NativeShell (NSH) port of the Qt frontend for the minimal `skanllm`
backend CLI. It keeps the menu display name **skanLLM** and drives OCR,
editing, export, models, sessions and workflow recovery through the backend
package instead of embedding Python or PySide6.

Backend repository: [`damszewdev/skanllm`](https://github.com/damszewdev/skanllm)
Qt frontend: [`damszewdev/skanllm-qt`](https://github.com/damszewdev/skanllm-qt)

## Features

- Qt layout recreated in NSH: header with brand, workflow steps, active model
  chip and settings; two-column body (`3:2`, right column capped at 820 px);
  left scroll with input tabs (OCR / ready OCR / session), export form and
  pinned action bar; right progress and result groups.
- Full workflow: full run (OCR/import → AI editing → export), staged OCR/import,
  edit, re-export in another format, pause/resume, workflow checkpoints and
  crash recovery, OCR session resume/restore/archive/discard.
- Dialogs: first-run hardware wizard with recommendations, settings, fine-grained
  post-OCR fixes, document metadata (including cover file/URL), model manager
  with install/remove/license confirmations, confirmation/alert dialogs.
- File/folder pickers via `zenity`/`kdialog`, drag and drop, multi-selection,
  automatic filename/metadata fill for a single input, progress/queue/ETA,
  speed metrics, notifications, copy result, open file/folder, after-finish
  actions, keyboard shortcuts (`Ctrl+O`, `Ctrl+Enter`, `Ctrl+,`), Polish and
  English catalogs with live language switching, persistent settings in NSH
  `Storage`.
- GPUI development host and Linux GTK package share the same TSX app.

## Requirements

- Python backend installed with the `skanllm` command on `PATH` (new backend
  CLI with `run`, `info`, `files`, `metadata`, `session`, `workflow`):

```bash
git clone https://github.com/damszewdev/skanllm.git
cd skanllm
python3 -m venv .venv
.venv/bin/pip install -e '.[pdf]'
export PATH="$PWD/.venv/bin:$PATH"
```

- Linux: `zenity` or `kdialog` for native pickers, `xdg-open` for opening
  files/folders, `notify-send` or NSH notifications for notifications.
- GPUI host on Linux also needs a Vulkan driver (and X11/Wayland with
  `libxkbcommon`); the GTK package needs GTK 4.14+ (prebuilt NSH runtime).

## GPUI

```bash
nsh check
nsh test
sh scripts/run_gpui.sh        # nsh run --target gpui
# or
nsh run --target gpui --background
```

`nsh run --target gpui` is the GPUI development host. The standalone GPUI build
embeds the NSH bundle in the Rust wrapper under `gpui/` (`nsh-platform-gpui`,
`gpui-fast`):

```bash
sh scripts/build_gpui.sh
# output: dist/skanLLM-<version>-linux-x86_64-gpui.tar.gz
```

`nsh package --target gpui` itself is refused by NSH; the wrapper is the
distributable GPUI app. It needs Vulkan, Wayland/X11 with libxkbcommon and
fontconfig.

## Linux GTK build

```bash
sh scripts/build_linux_gtk.sh
# output: dist/linux-gtk/skanLLM/ (directory + tar.gz)
```

The script runs `nsh package --target linux`, copies the
`skanllm-nativeshell` wrapper and creates
`dist/skanLLM-<version>-linux-x86_64-gtk.tar.gz`. The generated desktop entry
has `Name=skanLLM` and `Exec=skanLLM`. The packaged app needs the `skanllm`
backend CLI on `PATH` at runtime.

AppImage build (needs `appimagetool` on `PATH` or `NSH_APPIMAGETOOL`):

```bash
sh scripts/build_appimage.sh
# output: dist/skanLLM-<version>-x86_64.AppImage
```

GitHub Actions workflow [`.github/workflows/appimage.yml`](.github/workflows/appimage.yml)
builds the AppImage on pushes/PRs; the release workflow attaches it to `v*`
releases. Like the GTK package, the AppImage uses the host GTK 4/WebKitGTK
runtime and needs the `skanllm` backend CLI on `PATH`.

## Tests

```bash
nsh check
nsh test
# real backend/UI integration on the Linux host (optional):
PATH="$PWD/../skanllm/.venv/bin:$PATH" nsh test --target linux
```

## Layout

```text
App.tsx             entry point mounting src/App.tsx
src/App.tsx         main window state, layout, workflow and progress handling
src/api.ts          skanllm CLI bridge, process spawn, pickers, notifications
src/dialogs.tsx     metadata, fixes, settings, models, first-run, confirm dialogs
src/ui.tsx          Qt-like styled primitives (buttons, inputs, groups, lists)
src/settings.ts     settings persistence, defaults, summaries, formatting
src/i18n.ts         Polish/English translator and system language detection
src/locales.ts      generated pl/en catalogs matching skanllm_core
src/types.ts        shared types
nsh.json            app metadata, window, theme and capabilities
```

## Licence

MIT — see [`LICENSE`](LICENSE).
