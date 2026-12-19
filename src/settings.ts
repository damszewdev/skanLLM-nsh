import { Storage } from "nsh";
import type { DocumentMetadata, Fixes, InfoPayload, Settings, ThemePreference } from "./types";
import type { Translate } from "./i18n";

export const SURYA_MODEL = "hf://datalab-to/surya-ocr-2.5-gguf:Q8_0";
export const DEFAULT_EDITOR_MODEL = "lfm3-1.7b";
export const DEFAULT_URL = "http://127.0.0.1:8080/v1";

export const FIX_KEYS: (keyof Fixes)[] = [
  "strip_tokens",
  "page_furniture",
  "generate_metadata",
  "numbered_runs",
  "dialogue_lists",
  "merge_lines",
  "reorder_blocks",
  "toc",
  "llm_order",
  "llm_image_breaks",
  "llm_list_levels",
  "llm_merge",
  "llm_headings",
  "llm_metadata",
];

export const FIX_GROUPS: {
  titleKey: string;
  items: { key: keyof Fixes; labelKey: string; helpKey: string }[];
}[] = [
  {
    titleKey: "fixes.scripts",
    items: [
      { key: "strip_tokens", labelKey: "fixes.strip_tokens", helpKey: "fixes.strip_tokens_help" },
      { key: "page_furniture", labelKey: "fixes.page_furniture", helpKey: "fixes.page_furniture_help" },
      {
        key: "generate_metadata",
        labelKey: "fixes.generate_metadata",
        helpKey: "fixes.generate_metadata_help",
      },
      { key: "numbered_runs", labelKey: "fixes.numbered_runs", helpKey: "fixes.numbered_runs_help" },
      { key: "dialogue_lists", labelKey: "fixes.dialogue_lists", helpKey: "fixes.dialogue_lists_help" },
      { key: "merge_lines", labelKey: "fixes.merge_lines", helpKey: "fixes.merge_lines_help" },
      { key: "reorder_blocks", labelKey: "fixes.reorder_blocks", helpKey: "fixes.reorder_blocks_help" },
      { key: "toc", labelKey: "fixes.toc", helpKey: "fixes.toc_help" },
    ],
  },
  {
    titleKey: "fixes.llm",
    items: [
      { key: "llm_order", labelKey: "fixes.llm_order", helpKey: "fixes.llm_order_help" },
      {
        key: "llm_image_breaks",
        labelKey: "fixes.llm_image_breaks",
        helpKey: "fixes.llm_image_breaks_help",
      },
      { key: "llm_list_levels", labelKey: "fixes.llm_list_levels", helpKey: "fixes.llm_list_levels_help" },
      { key: "llm_merge", labelKey: "fixes.llm_merge", helpKey: "fixes.llm_merge_help" },
      { key: "llm_headings", labelKey: "fixes.llm_headings", helpKey: "fixes.llm_headings_help" },
      { key: "llm_metadata", labelKey: "fixes.llm_metadata", helpKey: "fixes.llm_metadata_help" },
    ],
  },
];

export const METADATA_TYPES: { value: string; labelKey: string }[] = [
  { value: "", labelKey: "metadata.none" },
  { value: "book", labelKey: "metadata.book" },
  { value: "article", labelKey: "metadata.article" },
  { value: "report", labelKey: "metadata.report" },
  { value: "document", labelKey: "metadata.document" },
];

export const AFTER_FINISH_OPTIONS = ["nothing", "quit", "suspend", "shutdown"] as const;

export function defaultFixes(): Fixes {
  return {
    strip_tokens: true,
    page_furniture: true,
    generate_metadata: true,
    numbered_runs: true,
    dialogue_lists: true,
    merge_lines: true,
    reorder_blocks: true,
    toc: true,
    llm_order: true,
    llm_image_breaks: true,
    llm_list_levels: true,
    llm_merge: true,
    llm_headings: true,
    llm_metadata: true,
  };
}

export function defaultSettings(): Settings {
  return {
    engine: "surya",
    model: SURYA_MODEL,
    url: DEFAULT_URL,
    parallel: 4,
    dpi: 192,
    pandoc_chunk_pages: 50,
    grounding: true,
    fix_flow: true,
    flow_qwen: true,
    flow_thinking: false,
    flow_model: DEFAULT_EDITOR_MODEL,
    webp_images: true,
    export_ocr_formats: true,
    repair_empty: true,
    force_missed_ocr: false,
    notifications: true,
    language: "system",
    theme: "system",
    fixes: defaultFixes(),
  };
}

export function defaultMetadata(): DocumentMetadata {
  return {
    kind: "",
    title: "",
    author: "",
    publisher: "",
    year: "",
    identifier: "",
    language: "pl",
    cover: "",
  };
}

export function asBool(value: unknown): boolean {
  if (value === true) return true;
  const text = String(value ?? "").trim().toLowerCase();
  return text === "1" || text === "true" || text === "yes" || text === "on";
}

export function defaultModel(engineKey: string, info: InfoPayload, current: string = SURYA_MODEL): string {
  const engine = info.engines.find((item) => item.key === engineKey);
  return engine ? engine.default_model : current;
}

export function editorLabel(key: string, info: InfoPayload): string {
  return info.editors.find((item) => item.key === key)?.label ?? key;
}

export function engineLabel(key: string, info: InfoPayload): string {
  const engine = info.engines.find((item) => item.key === key);
  return engine ? engine.settings_label || engine.label : key;
}

export function modelLabel(settings: Settings, info: InfoPayload): string {
  const engine = info.engines.find((item) => item.key === settings.engine);
  if (!engine) return settings.model;
  if (["chrome-lens", "ocria", "paddle", "pleias", "pleias-extended"].includes(engine.key)) {
    return engine.settings_label || engine.label;
  }
  if (settings.model === engine.default_model) return engine.label;
  return settings.model.replace(/^hf:\/\//, "").split(":")[0];
}

export function settingsSummary(settings: Settings, info: InfoPayload): string {
  const engine = info.engines.find((item) => item.key === settings.engine);
  const flags: string[] = [];
  if (engine) {
    if (engine.mode) flags.push(engine.mode);
    else if (engine.supports_grounding && settings.grounding) flags.push("grounding");
    if (engine.supports_mtp) flags.push("MTP");
  }
  if (settings.fix_flow) flags.push("fix-flow");
  if (settings.fix_flow && settings.flow_qwen) flags.push(editorLabel(settings.flow_model, info));
  if (settings.webp_images) flags.push("WebP");
  return [modelLabel(settings, info), ...flags].join(" · ");
}

export async function loadSettings(info: InfoPayload): Promise<Settings> {
  const defaults = defaultSettings();
  let stored: Record<string, unknown> = {};
  try {
    const raw = await Storage.getItem("settings");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) stored = parsed;
    }
  } catch {
    stored = {};
  }
  const fixes = defaultFixes();
  const storedFixes = stored.fixes;
  if (storedFixes && typeof storedFixes === "object") {
    for (const key of FIX_KEYS) {
      const value = (storedFixes as Record<string, unknown>)[key];
      if (value !== undefined) fixes[key] = asBool(value);
    }
  } else if (typeof storedFixes === "string") {
    try {
      const parsed = JSON.parse(storedFixes);
      if (parsed && typeof parsed === "object") {
        for (const key of FIX_KEYS) {
          if ((parsed as Record<string, unknown>)[key] !== undefined) {
            fixes[key] = asBool((parsed as Record<string, unknown>)[key]);
          }
        }
      }
    } catch {
      // ignore malformed legacy value
    }
  }
  const value = (key: string, fallback: unknown) => (stored[key] !== undefined ? stored[key] : fallback);
  let flowQwen = asBool(value("flow_qwen", stored.flow_gemma !== undefined ? stored.flow_gemma : defaults.flow_qwen));
  let engine = String(value("engine", defaults.engine));
  if (!info.engines.some((item) => item.key === engine)) engine = "surya";
  let language = String(value("language", defaults.language));
  if (!["system", "pl", "en"].includes(language)) language = "system";
  let theme = String(value("theme", defaults.theme));
  if (!["system", "light", "dark"].includes(theme)) theme = "system";
  let flowModel = String(value("flow_model", defaults.flow_model));
  if (!info.editors.some((item) => item.key === flowModel)) flowModel = info.default_editor || DEFAULT_EDITOR_MODEL;
  const clamp = (raw: unknown, low: number, high: number, fallback: number): number => {
    const number = Number(raw);
    if (!Number.isFinite(number)) return fallback;
    return Math.max(low, Math.min(high, Math.trunc(number)));
  };
  return {
    engine,
    model: defaultModel(engine, info, String(value("model", defaults.model))),
    url: String(value("url", defaults.url)) || defaults.url,
    parallel: clamp(value("parallel", defaults.parallel), 1, 32, defaults.parallel),
    dpi: clamp(value("dpi", defaults.dpi), 72, 600, defaults.dpi),
    pandoc_chunk_pages: clamp(value("pandoc_chunk_pages", defaults.pandoc_chunk_pages), 1, 1000, defaults.pandoc_chunk_pages),
    grounding: asBool(value("grounding", defaults.grounding)),
    fix_flow: asBool(value("fix_flow", defaults.fix_flow)),
    flow_qwen: flowQwen,
    flow_thinking: asBool(value("flow_thinking", defaults.flow_thinking)),
    flow_model: flowModel,
    webp_images: true,
    export_ocr_formats: asBool(value("export_ocr_formats", defaults.export_ocr_formats)),
    repair_empty: asBool(value("repair_empty", defaults.repair_empty)),
    force_missed_ocr: asBool(value("force_missed_ocr", defaults.force_missed_ocr)),
    notifications: asBool(value("notifications", defaults.notifications)),
    language,
    theme: theme as ThemePreference,
    fixes,
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await Storage.setItem("settings", JSON.stringify(settings));
    await Storage.setItem("setup_done", "true");
  } catch {
    // Storage can be unavailable in tests/embedded hosts; the UI still works for the session.
  }
}

export async function needsFirstTimeSetup(): Promise<boolean> {
  try {
    if (asBool(await Storage.getItem("setup_done"))) return false;
    if (await Storage.getItem("settings")) {
      await Storage.setItem("setup_done", "true");
      return false;
    }
  } catch {
    return false;
  }
  return true;
}

export async function markSetupDone(): Promise<void> {
  try {
    await Storage.setItem("setup_done", "true");
  } catch {
    // ignore
  }
}

export async function loadOutputDir(): Promise<string> {
  try {
    return String((await Storage.getItem("output_dir")) || "").trim();
  } catch {
    return "";
  }
}

export async function saveOutputDir(path: string): Promise<void> {
  try {
    await Storage.setItem("output_dir", path);
  } catch {
    // ignore
  }
}

export async function loadAfterFinish(): Promise<string> {
  try {
    const value = String((await Storage.getItem("after_finish")) || "nothing");
    return (AFTER_FINISH_OPTIONS as readonly string[]).includes(value) ? value : "nothing";
  } catch {
    return "nothing";
  }
}

export async function saveAfterFinish(value: string): Promise<void> {
  try {
    await Storage.setItem(
      "after_finish",
      (AFTER_FINISH_OPTIONS as readonly string[]).includes(value) ? value : "nothing",
    );
  } catch {
    // ignore
  }
}

export function safeStem(name: string): string {
  const base = String(name || "").split(/[\\/]/).pop() || "";
  const lastDot = base.lastIndexOf(".");
  const stem = lastDot > 0 ? base.slice(0, lastDot) : base;
  const cleaned = stem
    .replace(/[^\p{L}\p{N}_.-]+/gu, "_")
    .replace(/^[._]+|[._]+$/g, "");
  return cleaned || "dokument";
}

export function stemOf(name: string): string {
  const base = String(name || "").split(/[\\/]/).pop() || "";
  const lastDot = base.lastIndexOf(".");
  return lastDot > 0 ? base.slice(0, lastDot) : base;
}

export function basename(path: string): string {
  const trimmed = String(path || "").replace(/[\\/]+$/g, "");
  return trimmed.split(/[\\/]/).pop() || "";
}

export function formatEta(seconds: number | null | undefined): string {
  const total = Math.max(0, Math.trunc(Number(seconds || 0)));
  if (total < 60) return `${total} s`;
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  if (minutes < 60) return secs ? `${minutes} min ${secs} s` : `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    return rest ? `${days} d ${rest} h` : `${days} d`;
  }
  return mins ? `${hours}h ${mins} min` : `${hours}h`;
}

export function formatSpeed(pagesPerSecond: number | null | undefined): { value: number; unit: "min" | "s" } {
  const speed = Math.max(0, Number(pagesPerSecond || 0));
  if (speed < 0.5) return { value: speed * 60, unit: "min" };
  return { value: speed, unit: "s" };
}

export function metadataTypeLabel(t: Translate, kind: string): string {
  const entry = METADATA_TYPES.find((item) => item.value === kind);
  return t(entry ? entry.labelKey : "metadata.none");
}

export function metadataSummary(t: Translate, metadata: DocumentMetadata): string {
  const details = [metadata.title, metadata.author, metadata.publisher, metadata.year]
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .join(" · ");
  return details || metadataTypeLabel(t, metadata.kind);
}

export function metadataFromPartial(data: Partial<DocumentMetadata> | null | undefined): DocumentMetadata {
  const base = defaultMetadata();
  if (!data) return base;
  return {
    kind: String(data.kind ?? base.kind),
    title: String(data.title ?? base.title),
    author: String(data.author ?? base.author),
    publisher: String(data.publisher ?? base.publisher),
    year: String(data.year ?? base.year),
    identifier: String(data.identifier ?? base.identifier),
    language: String(data.language ?? base.language) || "pl",
    cover: String(data.cover ?? base.cover),
  };
}
