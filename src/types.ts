export interface Fixes {
  strip_tokens: boolean;
  page_furniture: boolean;
  generate_metadata: boolean;
  numbered_runs: boolean;
  dialogue_lists: boolean;
  merge_lines: boolean;
  reorder_blocks: boolean;
  toc: boolean;
  llm_order: boolean;
  llm_image_breaks: boolean;
  llm_list_levels: boolean;
  llm_merge: boolean;
  llm_headings: boolean;
  llm_metadata: boolean;
}

export type FixKey = keyof Fixes;

export type ThemePreference = "system" | "light" | "dark";

export interface Settings {
  engine: string;
  model: string;
  url: string;
  parallel: number;
  dpi: number;
  pandoc_chunk_pages: number;
  grounding: boolean;
  fix_flow: boolean;
  flow_qwen: boolean;
  flow_thinking: boolean;
  flow_model: string;
  webp_images: boolean;
  export_ocr_formats: boolean;
  repair_empty: boolean;
  force_missed_ocr: boolean;
  notifications: boolean;
  language: string;
  theme: ThemePreference;
  fixes: Fixes;
}

export interface DocumentMetadata {
  kind: string;
  title: string;
  author: string;
  publisher: string;
  year: string;
  identifier: string;
  language: string;
  cover: string;
}

export interface EngineInfo {
  key: string;
  label: string;
  settings_label: string;
  catalog_label: string;
  default_model: string;
  reference: string;
  aliases: string[];
  mode: string;
  needs_server: boolean;
  cloud: boolean;
  supports_grounding: boolean;
  supports_mtp: boolean;
  uses_parallel: boolean;
  uses_dpi: boolean;
  repairs_empty: boolean;
  catalog: boolean;
  manageable: boolean;
  license_required: boolean;
  license_title: string;
  license_text: string;
}

export interface EditorInfo {
  key: string;
  reference: string;
  label: string;
  default: boolean;
}

export interface LanguageInfo {
  code: string;
  name: string;
}

export interface GpuInfo {
  name: string;
  vram_gb: number | null;
}

export interface HardwareInfo {
  cpu: string;
  cores: number;
  ram_gb: number | null;
  gpus: GpuInfo[];
  vram_gb: number | null;
}

export interface RecommendationInfo {
  engine: string;
  editor_model: string;
  editor_enabled: boolean;
  ocr_reason: string;
  editor_reason: string;
}

export interface InfoPayload {
  version: string;
  engines: EngineInfo[];
  editors: EditorInfo[];
  default_editor: string;
  languages: LanguageInfo[];
  hardware: HardwareInfo;
  recommendation: RecommendationInfo;
}

export interface ModelEntry {
  model: string;
  role: string;
  size: string;
  status: string;
  key: string;
  kind: string;
  role_key: string;
  label: string;
  reference: string;
  installed: boolean;
  license_required: boolean;
  license_title: string;
  license_text: string;
}

export interface FileEntry {
  path: string;
  name: string;
  stem: string;
}

export interface CollectFilesResult {
  files: FileEntry[];
  base: string | null;
  auto_filename: string;
}

export interface MetadataInspectResult {
  found: boolean;
  metadata: DocumentMetadata | null;
}

export interface SessionSummary {
  files: number;
  complete: number;
  pages: number;
}

export interface SessionInspectResult {
  found: boolean;
  root?: string;
  output_root?: string;
  archive?: boolean;
  source?: string;
  summary?: SessionSummary;
  log_path?: string;
  html_paths?: string[];
  can_resume?: boolean;
  can_ready?: boolean;
}

export interface SessionArchiveResult {
  found: boolean;
  archive?: boolean;
  archived?: string | null;
  root?: string;
  output_root?: string;
}

export interface WorkflowInspectResult {
  exists: boolean;
  manifest?: Record<string, unknown> | null;
  stage?: string | null;
  files?: number;
}

export interface RunResult {
  ok?: boolean;
  paused?: boolean;
  stage?: string;
  documents?: number;
  names?: string[];
  paths?: string[];
  errors?: string[];
  markdown?: string;
  error?: string;
}

export interface ProgressEvent {
  type: string;
  [key: string]: unknown;
}

export interface RunOptions {
  inputs: string[];
  ready: boolean;
  stage: "full" | "ocr" | "edit" | "export";
  outputDir: string;
  format: string;
  name: string;
  batch: boolean;
  metadata: DocumentMetadata;
  settings: Settings;
  resume: boolean;
  pauseFile: string | null;
  onEvent: (event: ProgressEvent) => void;
  onLog: (line: string) => void;
}

export interface RunHandle {
  promise: Promise<RunResult>;
  kill: () => void;
}
