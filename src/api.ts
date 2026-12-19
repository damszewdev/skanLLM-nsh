import process from "process";
import fs from "fs/promises";
import { Clipboard, Notifications } from "nsh";
import type {
  CollectFilesResult,
  InfoPayload,
  MetadataInspectResult,
  ModelEntry,
  RunHandle,
  RunOptions,
  RunResult,
  SessionArchiveResult,
  SessionInspectResult,
  WorkflowInspectResult,
} from "./types";
import { FIX_KEYS } from "./settings";

function homeDir(): string {
  return process.env.HOME || process.dataDir || ".";
}

function dataDir(): string {
  return process.dataDir || process.env.HOME || ".";
}

export function joinPath(...parts: string[]): string {
  const filtered = parts.filter((part) => part !== undefined && part !== null && part !== "");
  if (filtered.length === 0) return "";
  let result = filtered[0];
  for (const part of filtered.slice(1)) {
    if (result.endsWith("/")) result = result.slice(0, -1);
    result += "/" + String(part).replace(/^\/+/, "");
  }
  return result;
}

export function homeDirectory(): string {
  return homeDir();
}

export function appDataDirectory(): string {
  return dataDir();
}

export function pauseFlagPath(): string {
  return joinPath(dataDir(), "skanllm-pause.flag");
}

async function runJson<T>(args: string[], timeoutMs = 120000): Promise<T> {
  const result = await process.run("skanllm", args, { timeoutMs });
  if (result.code !== 0) {
    const detail = (result.stderr || result.stdout || "").trim();
    throw new Error(detail || `skanllm ${args[0]} zakończył się kodem ${result.code ?? "?"}`);
  }
  const text = result.stdout.trim();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export const api = {
  info(): Promise<InfoPayload> {
    return runJson<InfoPayload>(["info", "--json"], 120000);
  },

  modelsList(): Promise<ModelEntry[]> {
    return runJson<ModelEntry[]>(["models", "list", "--json"], 180000);
  },

  modelsInstall(reference: string, onLine: (line: string) => void): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
      let last = "";
      let child: ReturnType<typeof process.spawn>;
      try {
        child = process.spawn("skanllm", ["models", "install", reference, "--accept-license"], {
          lines: true,
        });
      } catch (error) {
        resolve({ ok: false, error: String(error) });
        return;
      }
      child.on("stdout", (line) => {
        if (line.trim()) {
          last = line.trim();
          onLine(line.trim());
        }
      });
      child.on("stderr", (line) => {
        if (line.trim()) {
          last = line.trim();
          onLine(line.trim());
        }
      });
      child.on("exit", ({ code, error }) => {
        if (error) resolve({ ok: false, error: String(error) });
        else if (code === 0) resolve({ ok: true });
        else resolve({ ok: false, error: last || `Kod wyjścia ${code ?? "?"}` });
      });
    });
  },

  modelsRemove(reference: string, onLine: (line: string) => void): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
      let last = "";
      let child: ReturnType<typeof process.spawn>;
      try {
        child = process.spawn("skanllm", ["models", "remove", reference], { lines: true });
      } catch (error) {
        resolve({ ok: false, error: String(error) });
        return;
      }
      child.on("stdout", (line) => {
        if (line.trim()) {
          last = line.trim();
          onLine(line.trim());
        }
      });
      child.on("stderr", (line) => {
        if (line.trim()) {
          last = line.trim();
          onLine(line.trim());
        }
      });
      child.on("exit", ({ code, error }) => {
        if (error) resolve({ ok: false, error: String(error) });
        else if (code === 0) resolve({ ok: true });
        else resolve({ ok: false, error: last || `Kod wyjścia ${code ?? "?"}` });
      });
    });
  },

  collectFiles(paths: string[]): Promise<CollectFilesResult> {
    return runJson<CollectFilesResult>(["files", "collect", ...paths, "--json"], 120000);
  },

  inspectMetadata(path: string): Promise<MetadataInspectResult> {
    return runJson<MetadataInspectResult>(["metadata", "inspect", path, "--json"], 60000);
  },

  sessionInspect(path: string): Promise<SessionInspectResult> {
    return runJson<SessionInspectResult>(["session", "inspect", path, "--json"], 60000);
  },

  sessionArchive(path: string): Promise<SessionArchiveResult> {
    return runJson<SessionArchiveResult>(["session", "archive", path, "--json"], 60000);
  },

  sessionDiscard(outputDir: string): Promise<{ discarded: boolean }> {
    return runJson<{ discarded: boolean }>(["session", "discard", outputDir, "--json"], 60000);
  },

  workflowInspect(outputDir: string): Promise<WorkflowInspectResult> {
    return runJson<WorkflowInspectResult>(["workflow", "inspect", outputDir, "--json"], 60000);
  },

  workflowClear(outputDir: string): Promise<{ cleared: boolean }> {
    return runJson<{ cleared: boolean }>(["workflow", "clear", outputDir, "--json"], 60000);
  },

  run(options: RunOptions): RunHandle {
    const s = options.settings;
    const args = ["run", ...options.inputs];
    if (options.ready) args.push("--ready");
    args.push(
      "--stage",
      options.stage,
      "-o",
      options.outputDir,
      "--format",
      options.format,
      "--name",
      options.name,
      "--engine",
      s.engine,
      "--model",
      s.model,
      "--url",
      s.url,
      "--parallel",
      String(s.parallel),
      "--dpi",
      String(s.dpi),
      s.grounding ? "--grounding" : "--no-grounding",
      s.repair_empty ? "--repair-empty" : "--no-repair-empty",
      s.force_missed_ocr ? "--force-missed-ocr" : "--no-force-missed-ocr",
      s.webp_images ? "--webp-images" : "--no-webp-images",
      s.export_ocr_formats ? "--doclang" : "--no-doclang",
      "--pandoc-chunk-pages",
      String(s.pandoc_chunk_pages),
      options.batch ? "--batch" : "--no-batch",
    );
    if (options.resume) args.push("--resume");
    if (options.stage === "full" || options.stage === "ocr") args.push("--manage-server");
    args.push(s.fix_flow ? "--fix" : "--no-fix");
    for (const key of FIX_KEYS) {
      const flag = key.replace(/_/g, "-");
      args.push(s.fixes[key] ? `--${flag}` : `--no-${flag}`);
    }
    args.push(
      s.flow_qwen ? "--edit" : "--no-edit",
      "--editor",
      s.flow_model,
      s.flow_thinking ? "--thinking" : "--no-thinking",
      "--kind",
      options.metadata.kind || "",
      "--title",
      options.metadata.title || "",
      "--author",
      options.metadata.author || "",
      "--publisher",
      options.metadata.publisher || "",
      "--year",
      options.metadata.year || "",
      "--identifier",
      options.metadata.identifier || "",
      "--language",
      options.metadata.language || "pl",
      "--cover",
      options.metadata.cover || "",
    );
    if (options.pauseFile) args.push("--pause-file", options.pauseFile);
    args.push("--events");

    let child: ReturnType<typeof process.spawn> | null = null;
    let settled = false;
    let result: RunResult | null = null;
    let resolvePromise: ((value: RunResult) => void) | null = null;
    const promise = new Promise<RunResult>((resolve) => {
      resolvePromise = resolve;
    });
    const finish = (value: RunResult) => {
      if (settled) return;
      settled = true;
      if (resolvePromise) resolvePromise(value);
    };
    try {
      child = process.spawn("skanllm", args, { lines: true });
    } catch (error) {
      finish({ ok: false, error: String(error) });
      return { promise, kill: () => undefined };
    }
    const started = child;
    started.on("stdout", (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      if (trimmed.startsWith("{")) {
        try {
          const parsed = JSON.parse(trimmed) as Record<string, unknown>;
          if (parsed.type === "result") {
            result = parsed as unknown as RunResult;
            finish(result);
            return;
          }
          options.onEvent(parsed as { type: string; [key: string]: unknown });
          return;
        } catch {
          // Not JSON after all: keep it in the log.
        }
      }
      options.onLog(trimmed);
    });
    started.on("stderr", (line) => {
      if (line.trim()) options.onLog(line.trim());
    });
    started.on("exit", ({ code, signal, error }) => {
      if (result) {
        finish(result);
        return;
      }
      const detail = error
        ? String(error)
        : signal
          ? `Przerwano (${signal})`
          : code === 0
            ? undefined
            : `Kod wyjścia ${code ?? "?"}`;
      finish({ ok: code === 0, error: detail });
    });
    return {
      promise,
      kill: () => {
        try {
          started.kill();
        } catch {
          // child already ended
        }
      },
    };
  },

  async setPauseFlag(): Promise<void> {
    const path = pauseFlagPath();
    try {
      await fs.mkdir(dataDir(), { recursive: true });
      await fs.writeFile(path, "pause");
    } catch {
      try {
        await process.run("touch", [path], { timeoutMs: 5000 });
      } catch {
        // ignore; backend will keep running until cancelled
      }
    }
  },

  async clearPauseFlag(): Promise<void> {
    const path = pauseFlagPath();
    try {
      await fs.unlink(path);
    } catch {
      try {
        await process.run("rm", ["-f", path], { timeoutMs: 5000 });
      } catch {
        // absent is fine
      }
    }
  },

  async isDir(path: string): Promise<boolean> {
    try {
      const stat = await fs.stat(path);
      return stat.isDirectory();
    } catch {
      try {
        const stat = await runJson<{ is_dir: boolean }>(["files", "stat", path, "--json"], 30000);
        return !!stat.is_dir;
      } catch {
        return false;
      }
    }
  },

  async isFile(path: string): Promise<boolean> {
    try {
      const stat = await fs.stat(path);
      return stat.isFile();
    } catch {
      try {
        const stat = await runJson<{ is_file: boolean }>(["files", "stat", path, "--json"], 30000);
        return !!stat.is_file;
      } catch {
        return false;
      }
    }
  },

  async copyText(text: string): Promise<void> {
    await Clipboard.writeText(text);
  },

  async notify(title: string, body: string): Promise<void> {
    try {
      await Notifications.show({ id: `skanllm-${Date.now()}`, title, body });
      return;
    } catch {
      // Fall back to notify-send on Linux desktops.
    }
    try {
      await process.run("notify-send", ["-a", "skanLLM", title, body], { timeoutMs: 5000 });
    } catch {
      // notifications are best effort
    }
  },

  async openPath(path: string): Promise<void> {
    const result = await process.run("xdg-open", [path], { timeoutMs: 10000 });
    if (result.code !== 0) {
      throw new Error((result.stderr || result.stdout || "").trim() || "Nie udało się otworzyć ścieżki.");
    }
  },

  async applyAfterFinish(action: string): Promise<void> {
    if (action === "quit") {
      process.exit(0);
      return;
    }
    if (action === "suspend" || action === "shutdown") {
      const command = action === "suspend" ? "suspend" : "poweroff";
      const result = await process.run("systemctl", [command], { timeoutMs: 10000 });
      if (result.code !== 0) {
        throw new Error((result.stderr || result.stdout || "").trim() || `systemctl ${command}`);
      }
    }
  },

  async pickFiles(t: (key: string) => string, start: string): Promise<string[]> {
    return picker(
      [
        "--file-selection",
        `--title=${t("dialogs.choose_documents")}`,
        "--multiple",
        "--separator",
        "\n",
        `--filename=${start}/`,
        `--file-filter=${t("dialogs.pdf_filter")}`,
        `--file-filter=${t("dialogs.images_filter")}`,
        `--file-filter=${t("dialogs.all_files_filter")}`,
      ],
      [
        "--getopenfilename",
        start,
        kdialogFilter([t("dialogs.pdf_filter"), t("dialogs.images_filter"), t("dialogs.all_files_filter")]),
        "--multiple",
      ],
    );
  },

  async pickHtml(t: (key: string) => string, start: string): Promise<string[]> {
    return picker(
      [
        "--file-selection",
        `--title=${t("dialogs.choose_html")}`,
        `--filename=${start}/`,
        `--file-filter=${t("dialogs.html_filter")}`,
      ],
      ["--getopenfilename", start, kdialogFilter([t("dialogs.html_filter")])],
    );
  },

  async pickReadyFiles(t: (key: string) => string, start: string): Promise<string[]> {
    return picker(
      [
        "--file-selection",
        `--title=${t("dialogs.choose_ready")}`,
        "--multiple",
        "--separator",
        "\n",
        `--filename=${start}/`,
        `--file-filter=${t("dialogs.html_filter")}`,
      ],
      ["--getopenfilename", start, kdialogFilter([t("dialogs.html_filter")]), "--multiple"],
    );
  },

  async pickCover(t: (key: string) => string, start: string): Promise<string[]> {
    return picker(
      [
        "--file-selection",
        `--title=${t("dialogs.choose_cover")}`,
        `--filename=${start}/`,
        `--file-filter=${t("dialogs.image_filter")}`,
      ],
      ["--getopenfilename", start, kdialogFilter([t("dialogs.image_filter")])],
    );
  },

  async pickDirectory(t: (key: string) => string, start: string, title: string): Promise<string[]> {
    return picker(
      ["--file-selection", "--directory", `--title=${title}`, `--filename=${start}/`],
      ["--getexistingdirectory", start],
    );
  },
};

function kdialogFilter(filters: string[]): string {
  return filters
    .map((label) => {
      const separator = label.indexOf("|");
      if (separator < 0) return label;
      const name = label.slice(0, separator).trim();
      const globs = label.slice(separator + 1).trim();
      return `${globs}|${name}`;
    })
    .join("\n");
}

async function picker(zenityArgs: string[], kdialogArgs: string[]): Promise<string[]> {
  try {
    const result = await process.run("zenity", zenityArgs, { timeoutMs: 3600000 });
    if (result.code === 0) return splitLines(result.stdout);
    if (result.code === 1) return [];
  } catch {
    // zenity missing or denied; try kdialog
  }
  try {
    const result = await process.run("kdialog", kdialogArgs, { timeoutMs: 3600000 });
    if (result.code === 0) return splitLines(result.stdout);
    if (result.code === 1) return [];
  } catch {
    // no native picker available
  }
  return [];
}
