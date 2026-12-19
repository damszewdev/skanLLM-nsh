import { Scroll, Text, View, keymap, signal } from "nsh";
import type { Modifiers } from "nsh";
import { Tab, Tabs } from "nsh/base";
import { Window } from "nsh/desktop";
import process from "process";
import { DEFAULT_INFO } from "./defaults";
import { resolveLanguage, translate } from "./i18n";
import type { Translate } from "./i18n";
import { api, homeDirectory, joinPath, pauseFlagPath } from "./api";
import { applyTheme, currentPalette } from "./theme";
import {
  AFTER_FINISH_OPTIONS,
  DEFAULT_EDITOR_MODEL,
  METADATA_TYPES,
  basename,
  defaultMetadata,
  defaultModel,
  formatEta,
  formatSpeed,
  loadAfterFinish,
  loadOutputDir,
  loadSettings,
  markSetupDone,
  metadataFromPartial,
  metadataSummary,
  modelLabel,
  needsFirstTimeSetup,
  safeStem,
  saveAfterFinish,
  saveOutputDir,
  saveSettings,
  settingsSummary,
  stemOf,
} from "./settings";
import type {
  DocumentMetadata,
  FileEntry,
  Fixes,
  InfoPayload,
  ProgressEvent,
  RunHandle,
  RunResult,
  SessionInspectResult,
  Settings,
} from "./types";
import {
  ConfirmDialog,
  FirstRunDialog,
  FixesDialog,
  MetadataDialog,
  ModelManagerDialog,
  SettingsDialog,
} from "./dialogs";
import type { ConfirmOptions } from "./dialogs";
import {
  FieldRow,
  GroupBox,
  HintList,
  Option,
  QtButton,
  QtCheckbox,
  QtInput,
  QtProgress,
  QtSelect,
  tooltipNode,
} from "./ui";

type TextSpec = { key?: string; params?: Record<string, unknown>; raw?: boolean; text?: string };
type StageTone = "idle" | "working" | "ok" | "error";
type StageStatusSpec = TextSpec & { tone: StageTone };
type ActiveRun = "full" | "ocr" | "edit" | "export" | null;

const STEP_KEYS = ["main.step_ocr", "main.step_edit", "main.step_export"];

function defaultOutputPath(): string {
  const home = homeDirectory();
  return joinPath(home, "Downloads") || joinPath(process.dataDir || ".", "output");
}

function uriToPath(uri: string): string | null {
  if (typeof uri !== "string" || !uri) return null;
  if (uri.startsWith("file://")) {
    try {
      return decodeURIComponent(uri.slice(7));
    } catch {
      return uri.slice(7);
    }
  }
  if (uri.startsWith("/")) return uri;
  return null;
}

function App() {
  const info = signal<InfoPayload>(DEFAULT_INFO);
  const settings = signal<Settings>({
    engine: "surya",
    model: DEFAULT_INFO.engines.find((item) => item.key === "surya")?.default_model ?? "",
    url: "http://127.0.0.1:8080/v1",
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
    fixes: {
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
    },
  });
  const outputDir = signal(defaultOutputPath());
  const files = signal<FileEntry[]>([]);
  const selectedFiles = signal<string[]>([]);
  const readyFiles = signal<string[]>([]);
  const selectedReady = signal<string[]>([]);
  const sessionInfo = signal<SessionInspectResult | null>(null);
  const sessionArchivedFolder = signal("");
  const tab = signal<"ocr" | "ready" | "session">("ocr");
  const metadata = signal<DocumentMetadata>(defaultMetadata());
  const format = signal("markdown");
  const batch = signal(false);
  const filename = signal("");
  const workflowActive = signal(0);
  const workflowDone = signal<number[]>([]);
  const stageStatus = signal<StageStatusSpec>({ key: "main.stage_empty", tone: "idle" });
  const progressValue = signal(0);
  const progressIndeterminate = signal(false);
  const queueDone = signal(0);
  const queueTotal = signal(0);
  const queueLabelSpec = signal<TextSpec>({ key: "main.queue", params: { current: 0, total: 0 } });
  const queueEta = signal("");
  const queueTooltip = signal("");
  const progressLabel = signal<TextSpec>({ key: "common.ready" });
  const metricsLabel = signal<TextSpec>({ text: "", raw: true });
  const result = signal("");
  const outputPaths = signal<string[]>([]);
  const hasDocuments = signal(false);
  const edited = signal(false);
  const activeRun = signal<ActiveRun>(null);
  const paused = signal(false);
  const pausedMode = signal<"full" | "ocr">("full");
  const pauseRequested = signal(false);
  const dialog = signal<string | null>(null);
  const afterFinish = signal("nothing");
  const confirmOptions = signal<ConfirmOptions | null>(null);
  const dropActive = signal(false);
  const modelsOpen = signal(false);
  const pendingFixes = signal<{ fixes: Fixes; apply: (next: Fixes) => void } | null>(null);

  let winRef: any = null;
  let runHandle: RunHandle | null = null;
  let autoFilename: string | null = null;
  let autoTitle: string | null = null;
  let confirmResolver: ((id: string) => void) | null = null;
  let closing = false;
  let stageSuccess = false;
  let lastMarkdown = "";
  let lastDocumentCount = 0;
  let fileAnchor: string | null = null;
  let readyAnchor: string | null = null;
  let bootStarted = false;

  const t: Translate = (key, params) => translate(resolveLanguage(settings().language), key, params);

  const textOf = (spec: TextSpec): string => {
    if (spec.raw) return spec.text ?? "";
    if (spec.key) return t(spec.key, spec.params);
    return spec.text ?? "";
  };

  const stageStatusText = (): string => {
    const spec = stageStatus();
    if (spec.raw) return spec.text ?? "";
    if (spec.key) return t(spec.key, spec.params);
    return spec.text ?? "";
  };

  const stageStyle = (tone: StageTone) => {
    const colors = currentPalette();
    if (tone === "working") {
      return {
        backgroundColor: colors.stageWorkingBg,
        borderColor: colors.stageWorkingBorder,
        color: colors.stageWorkingText,
      };
    }
    if (tone === "ok") {
      return {
        backgroundColor: colors.stageOkBg,
        borderColor: colors.stageOkBorder,
        color: colors.stageOkText,
      };
    }
    if (tone === "error") {
      return {
        backgroundColor: colors.stageErrorBg,
        borderColor: colors.stageErrorBorder,
        color: colors.stageErrorText,
      };
    }
    return {
      backgroundColor: colors.stageBg,
      borderColor: colors.stageBorder,
      color: colors.stageText,
    };
  };

  const setStageStatus = (key: string, params: Record<string, unknown> | undefined, tone: StageTone) => {
    stageStatus.set({ key, params, tone });
  };

  const setStageStatusRaw = (text: string, tone: StageTone) => {
    stageStatus.set({ text, raw: true, tone });
  };

  const setProgressLabel = (key: string, params?: Record<string, unknown>) => {
    progressLabel.set({ key, params });
  };

  const setProgressLabelRaw = (text: string) => {
    progressLabel.set({ text, raw: true });
  };

  const setMetricsLabel = (key: string, params?: Record<string, unknown>) => {
    metricsLabel.set({ key, params });
  };

  const setMetricsLabelRaw = (text: string) => {
    metricsLabel.set({ text, raw: true });
  };

  const setWorkflowStep = (active: number, done: number[] = []) => {
    workflowActive.set(active);
    workflowDone.set(done);
  };

  const working = () => activeRun() !== null;

  const stepState = (index: number): "idle" | "active" | "done" => {
    const active = workflowActive();
    const done = workflowDone();
    if (done.includes(index) || (active >= 0 && index < active)) return "done";
    if (index === active) return "active";
    return "idle";
  };

  const stepStyle = (state: "idle" | "active" | "done") => {
    const colors = currentPalette();
    if (state === "active") {
      return {
        backgroundColor: colors.stepActiveBg,
        borderColor: colors.primaryBg,
        color: colors.stepActiveText,
      };
    }
    if (state === "done") {
      return {
        backgroundColor: colors.stepDoneBg,
        borderColor: colors.stepDoneBorder,
        color: colors.stageOkText,
      };
    }
    return {
      backgroundColor: colors.stepIdleBg,
      borderColor: colors.stepIdleBorder,
      color: colors.hint,
    };
  };

  const formatOptions = (): Option[] => [
    { value: "markdown", title: "Markdown" },
    { value: "html", title: t("main.format_html") },
    { value: "pdf", title: t("main.format_pdf") },
    { value: "docx", title: "DOCX" },
    { value: "odt", title: "ODT" },
    { value: "epub", title: "EPUB" },
    { value: "doclang", title: "DocLang (XML)" },
  ];

  const metadataTypeOptions = (): Option[] =>
    METADATA_TYPES.map((item) => ({ value: item.value, title: t(item.labelKey) }));

  const afterFinishOptions = (): Option[] =>
    AFTER_FINISH_OPTIONS.map((key) => ({ value: key, title: t(`main.after_${key}`) }));

  const sessionStatusText = (): string => {
    if (sessionArchivedFolder()) {
      return t("main.session_archived", { folder: sessionArchivedFolder() });
    }
    const current = sessionInfo();
    if (!current) return t("main.session_none");
    const summary = current.summary ?? { files: 0, complete: 0, pages: 0 };
    if (current.archive) {
      return t("main.session_archive_summary", {
        date: basename(current.root || ""),
        files: summary.files,
        pages: summary.pages,
        complete: summary.complete,
        log: current.log_path || "",
      });
    }
    return t("main.session_summary", {
      files: summary.files,
      pages: summary.pages,
      complete: summary.complete,
      log: current.log_path || "",
    });
  };

  const sessionCanResume = (): boolean => {
    const current = sessionInfo();
    return !!current && !current.archive && !!current.can_resume;
  };

  const sessionCanReady = (): boolean => {
    const current = sessionInfo();
    return !!current && (current.html_paths?.length ?? 0) > 0;
  };

  const queuePercent = (): number => {
    const total = queueTotal();
    if (total <= 0) return 0;
    return Math.max(0, Math.min(100, (queueDone() / total) * 100));
  };

  const runButtonText = (): string =>
    readyFiles().length > 0 ? t("main.load_ready") : t("main.run");

  const runAllEnabled = (): boolean => (files().length > 0 || readyFiles().length > 0) && !working();
  const runEnabled = (): boolean => (files().length > 0 || readyFiles().length > 0) && !working();
  const editEnabled = (): boolean =>
    hasDocuments() && !edited() && settings().fix_flow && !working();
  const reexportEnabled = (): boolean => hasDocuments() && !working();
  const editTooltip = (): string => {
    if (!hasDocuments()) return t("messages.stage_need_documents");
    if (edited()) return t("messages.stage_already_edited");
    if (!settings().fix_flow) return t("messages.stage_edit_off");
    return t("messages.stage_edit_help");
  };
  const pauseEnabled = (): boolean => {
    if (pauseRequested()) return false;
    if (paused()) return true;
    const run = activeRun();
    if (run === "full") return true;
    if (run === "ocr") return readyFiles().length === 0;
    return false;
  };
  const pauseLabel = (): string => (paused() ? t("main.resume") : t("main.pause"));
  const formatHelp = (): string =>
    format() === "pdf" ? t("main.export_pdf_help") : t("main.export_help");

  const askConfirm = (options: ConfirmOptions): Promise<string> =>
    new Promise((resolve) => {
      confirmResolver = resolve;
      confirmOptions.set(options);
    });

  const handleConfirmAction = (id: string) => {
    const resolve = confirmResolver;
    confirmResolver = null;
    confirmOptions.set(null);
    if (resolve) resolve(id);
  };

  const showAlert = (title: string, message: string): Promise<string> =>
    askConfirm({
      title,
      message,
      actions: [{ id: "ok", label: t("common.ok"), primary: true }],
    });

  const notify = (title: string, body: string) => {
    if (!settings().notifications) return;
    void api.notify(title, body);
  };

  const maybeAfterFinish = () => {
    const action = afterFinish();
    if (!action || action === "nothing") return;
    afterFinish.set("nothing");
    void saveAfterFinish("nothing");
    setTimeout(() => {
      void api.applyAfterFinish(action).catch((error) => {
        notify(t("notifications.after_failed"), String(error));
      });
    }, 400);
  };

  const updateQueueEta = (seconds: unknown) => {
    const value = Number(seconds);
    if (!seconds || !Number.isFinite(value) || value <= 0) {
      queueEta.set("");
      return;
    }
    queueEta.set(t("main.queue_eta", { time: formatEta(value) }));
  };

  const onProgress = (event: ProgressEvent) => {
    const kind = String(event.type || "");
    if (kind === "start") {
      const total = Number(event.total ?? 0) || 0;
      progressIndeterminate.set(false);
      progressValue.set(0);
      if (total > 0) {
        queueTotal.set(total);
        queueDone.set(0);
        queueLabelSpec.set({ key: "main.queue", params: { current: 0, total } });
      }
      const totalPages = Number(event.total_pages ?? 0) || 0;
      queueTooltip.set(totalPages > 0 ? t("main.queue_pages", { pages: totalPages }) : "");
      setProgressLabel("progress.preparing");
      return;
    }
    if (kind === "file-loading") {
      setProgressLabel("messages.loading_pages", {
        name: String(event.name || t("status.processing")),
      });
      return;
    }
    if (kind === "file-repair") {
      setProgressLabel("messages.repairing_pages", {
        name: String(event.name || t("status.processing")),
        current: event.current ?? 0,
        total: event.total ?? 0,
      });
      return;
    }
    if (kind === "file-start" || kind === "file-pages") {
      setProgressLabelRaw(String(event.name || t("status.processing")));
      return;
    }
    if (kind === "file-done" || kind === "file-error") {
      const nextDone = queueDone() + 1;
      queueDone.set(nextDone);
      const total = queueTotal() || files().length;
      queueLabelSpec.set({ key: "main.queue", params: { current: nextDone, total } });
      updateQueueEta(event.queue_eta_seconds);
      return;
    }
    if (kind === "page-progress") {
      const total = Number(event.total_pages ?? 1) || 1;
      const processed = Number(event.processed_pages ?? 0) || 0;
      progressIndeterminate.set(false);
      progressValue.set(Math.max(0, Math.min(100, (processed / total) * 100)));
      setProgressLabelRaw(`${String(event.name || "")}: ${processed}/${total}`);
      const speed = formatSpeed(Number(event.pages_per_second ?? 0) || 0);
      let speedValue = speed.value.toFixed(1);
      if (resolveLanguage(settings().language) === "pl") speedValue = speedValue.replace(".", ",");
      const unitKey = speed.unit === "min" ? "browser.speed_unit_min" : "browser.speed_unit";
      setMetricsLabel("browser.page_metrics", {
        speed: `${speedValue} ${t(unitKey)}`,
        eta: formatEta(Number(event.eta_seconds ?? 0) || 0),
      });
      updateQueueEta(event.queue_eta_seconds);
      return;
    }
    if (kind === "pdf-progress") {
      const total = Math.max(1, Number(event.total ?? 1) || 1);
      const current = Math.max(0, Number(event.current ?? 0) || 0);
      progressIndeterminate.set(false);
      progressValue.set(Math.max(0, Math.min(100, (current / total) * 100)));
      setProgressLabel("progress.pdf_layer", {
        name: String(event.name || ""),
        current,
        total,
      });
      return;
    }
    if (kind === "flow-stage" || kind === "output-stage") {
      const stageKey = event.stage_key ? String(event.stage_key) : "";
      if (stageKey) setProgressLabel(stageKey, { model: String(event.model || "") });
      else setProgressLabelRaw(String(event.stage || t("status.finishing")));
      return;
    }
    if (kind === "model-stage") {
      progressIndeterminate.set(true);
      const stageKey = event.stage_key ? String(event.stage_key) : "";
      if (stageKey) setProgressLabel(stageKey, { model: String(event.model || "") });
      else setProgressLabelRaw(String(event.stage || t("status.model")));
      return;
    }
    if (kind === "model-warning") {
      setMetricsLabelRaw(String(event.message || ""));
      return;
    }
    if (kind === "flow-warning") {
      setMetricsLabelRaw(String(event.message || ""));
      setProgressLabelRaw(String(event.message || ""));
      return;
    }
    if (kind === "workflow-stage") {
      const stageKey = event.stage_key ? String(event.stage_key) : "";
      if (stageKey) setProgressLabel(stageKey);
      else setProgressLabelRaw(String(event.stage || ""));
      return;
    }
    if (kind === "edit-start") {
      const total = Math.max(1, Number(event.documents ?? 0) || 0);
      const pages = Math.max(1, Number(event.pages ?? 0) || 0);
      queueTotal.set(total);
      queueDone.set(0);
      queueLabelSpec.set({ key: "main.edit_queue", params: { current: 0, total } });
      queueEta.set("");
      progressIndeterminate.set(false);
      progressValue.set(0);
      setProgressLabel("progress.fix_flow");
      void pages;
      return;
    }
    if (kind === "edit-document") {
      const total = Math.max(1, Number(event.total ?? 0) || 0);
      const index = Math.max(0, Number(event.index ?? 0) || 0);
      const pages = Math.max(1, Number(event.pages ?? 0) || 0);
      const name = String(event.name || "");
      queueTotal.set(total);
      queueDone.set(index);
      queueLabelSpec.set({
        key: "main.edit_document",
        params: { current: index + 1, total, name, pages },
      });
      queueEta.set("");
      progressIndeterminate.set(false);
      progressValue.set(0);
      setProgressLabelRaw(name);
      return;
    }
    if (kind === "flow-progress") {
      const total = Math.max(1, Number(event.total ?? 1) || 1);
      const current = Number(event.current ?? 0) || 0;
      progressIndeterminate.set(false);
      progressValue.set(Math.max(0, Math.min(100, (current / total) * 100)));
      const stage = String(event.stage || t("progress.fix_flow"));
      const stageKeys: Record<string, string> = {
        "Porządkuję kolejność bloków": "progress.ordering",
        "Łączę fragmenty zdań": "progress.merging",
        "Redaguję nagłówki": "progress.headings",
        "Redaguję listy": "progress.lists",
        "Łączę zdania rozdzielone obrazem": "progress.image_breaks",
        "Przenoszę krótki tekst przed obraz": "progress.image_breaks",
      };
      if (stageKeys[stage]) setProgressLabel(stageKeys[stage]);
      else setProgressLabelRaw(stage);
      return;
    }
    if (kind === "flow-done") {
      setProgressLabel("main.fix_flow_summary", {
        repeated: event.repeated_removed ?? 0,
        merged: event.blocks_merged ?? 0,
      });
    }
  };

  const clearResultState = () => {
    outputPaths.set([]);
    lastMarkdown = "";
    result.set("");
    hasDocuments.set(false);
    edited.set(false);
    stageSuccess = false;
  };

  const runOptions = (
    stage: "full" | "ocr" | "edit" | "export",
    inputs: string[],
    ready: boolean,
    resume: boolean,
    pauseFile: string | null,
    name: string,
  ) => ({
    inputs,
    ready,
    stage,
    outputDir: outputDir().trim(),
    format: format(),
    name,
    batch: batch(),
    metadata: metadata(),
    settings: settings(),
    resume,
    pauseFile,
    onEvent: onProgress,
    onLog: (_line: string) => undefined,
  });

  const handleFullResult = (payload: RunResult) => {
    if (payload.paused) {
      paused.set(true);
      pausedMode.set("full");
      pauseRequested.set(false);
      const stage = String(payload.stage || "");
      const stageKey =
        stage === "ocr" ? "main.stage_ocr" : stage === "edit" ? "main.run_edit" : stage === "export" ? "main.export_action" : stage;
      const stageLabel =
        stage === "ocr"
          ? t("main.stage_ocr")
          : stage === "edit"
            ? t("main.run_edit")
            : stage === "export"
              ? t("main.export_action")
              : stageKey;
      const message = t("messages.paused_full", { stage: stageLabel });
      setProgressLabelRaw(message);
      setStageStatusRaw(message, "working");
      setWorkflowStep(stage === "ocr" ? 0 : stage === "edit" ? 1 : stage === "export" ? 2 : 0);
      return;
    }
    if (payload.error && payload.ok !== true && !payload.paths) {
      stageSuccess = false;
      setProgressLabel("messages.error");
      if (!closing) void showAlert(t("messages.full_failed"), payload.error);
      return;
    }
    const errors = payload.errors ?? [];
    stageSuccess = !!payload.ok;
    edited.set(true);
    outputPaths.set(payload.paths ?? []);
    const documents = Number(payload.documents ?? 0) || 0;
    lastDocumentCount = documents;
    hasDocuments.set(documents > 0);
    if (documents > 0 && payload.markdown !== undefined) {
      lastMarkdown = payload.markdown;
      result.set(payload.markdown.slice(0, 200000));
    }
    progressIndeterminate.set(false);
    progressValue.set(100);
    const maxQueue = Math.max(1, queueTotal());
    queueTotal.set(maxQueue);
    queueDone.set(maxQueue);
    queueLabelSpec.set({ key: "main.edit_queue", params: { current: maxQueue, total: maxQueue } });
    queueEta.set("");
    setProgressLabel("messages.stage_full_done");
    const paths = payload.paths ?? [];
    if (paths.length > 0) {
      setStageStatus(
        "messages.stage_exported",
        { count: paths.length, paths: paths.slice(0, 3).join(", ") },
        errors.length ? "error" : "ok",
      );
    } else {
      setStageStatus("messages.stage_full_done", undefined, errors.length ? "error" : "ok");
    }
    setWorkflowStep(errors.length ? 2 : -1, [0, 1]);
    if (errors.length && !closing) void showAlert(t("messages.partial_result"), errors.join("\n"));
  };

  const handleFullFinished = () => {
    activeRun.set(null);
    runHandle = null;
    if (!paused()) {
      pauseRequested.set(false);
    }
    if (stageSuccess && !paused()) {
      notify(
        t("notifications.export_title"),
        t("notifications.export_body", { count: outputPaths().length }),
      );
      maybeAfterFinish();
    }
  };

  const runAll = async (resume = false) => {
    if (working()) return;
    if (!resume && files().length === 0 && readyFiles().length === 0) return;
    const output = outputDir().trim();
    if (!(await api.isDir(output))) {
      await showAlert(t("messages.no_output_folder"), t("messages.no_output_folder_detail"));
      return;
    }
    if (!resume) {
      const workflowInfo = await api.workflowInspect(output).catch(() => null);
      if (workflowInfo && workflowInfo.exists) {
        const stage = String(workflowInfo.stage ?? "?");
        const count = Number(workflowInfo.files ?? 0);
        const answer = await askConfirm({
          title: t("main.workflow_resume_title"),
          message: t("main.workflow_resume_question", { stage, files: count }),
          actions: [
            { id: "cancel", label: t("common.no") },
            { id: "yes", label: t("common.yes"), primary: true },
          ],
        });
        if (answer === "yes") resume = true;
        else await api.workflowClear(output).catch(() => undefined);
      }
    }
    clearResultState();
    paused.set(false);
    pausedMode.set("full");
    pauseRequested.set(false);
    queueDone.set(0);
    const totalItems = readyFiles().length > 0 ? readyFiles().length : files().length;
    queueTotal.set(totalItems);
    queueLabelSpec.set({ key: "main.queue", params: { current: 0, total: totalItems } });
    queueEta.set("");
    queueTooltip.set("");
    progressIndeterminate.set(true);
    progressValue.set(0);
    setProgressLabel("progress.workflow_start");
    setMetricsLabelRaw("");
    activeRun.set("full");
    setWorkflowStep(0);
    setStageStatus("main.stage_full", undefined, "working");
    const name = filename().trim() || t("main.untitled");
    const ready = readyFiles().length > 0;
    const inputs = ready ? [...readyFiles()] : files().map((entry) => entry.path);
    await api.clearPauseFlag();
    const handle = api.run(
      runOptions("full", inputs, ready, resume, pauseFlagPath(), name),
    );
    runHandle = handle;
    let payload: RunResult;
    try {
      payload = await handle.promise;
    } catch (error) {
      payload = { ok: false, error: String(error) };
    }
    handleFullResult(payload);
    handleFullFinished();
  };

  const handleOcrResult = (payload: RunResult) => {
    if (payload.paused) {
      paused.set(true);
      pausedMode.set("ocr");
      pauseRequested.set(false);
      setProgressLabel("messages.paused");
      stageSuccess = false;
      return;
    }
    if (payload.error && payload.ok !== true) {
      stageSuccess = false;
      setProgressLabel("messages.error");
      if (!closing) void showAlert(t("messages.ocr_failed"), payload.error);
      return;
    }
    if (payload.stage === "ocr" || payload.stage === "import") {
      const documents = Number(payload.documents ?? 0) || 0;
      lastDocumentCount = documents;
      hasDocuments.set(documents > 0);
      edited.set(false);
      lastMarkdown = "";
        outputPaths.set([]);
      result.set("");
      progressIndeterminate.set(false);
      progressValue.set(100);
      const message = t(
        payload.stage === "import" ? "messages.stage_loaded_ready" : "messages.stage_loaded_ocr",
        { count: documents },
      );
      setProgressLabelRaw(message);
      const errors = payload.errors ?? [];
      stageSuccess = !!payload.ok && errors.length === 0;
      setStageStatusRaw(message, stageSuccess ? "ok" : "error");
      if (stageSuccess) setWorkflowStep(1, [0]);
      if (errors.length && !closing) void showAlert(t("messages.partial_result"), errors.join("\n"));
      return;
    }
    stageSuccess = false;
    setProgressLabel("messages.error");
    if (!closing) void showAlert(t("messages.ocr_failed"), payload.error || "");
  };

  const handleOcrFinished = () => {
    activeRun.set(null);
    runHandle = null;
    if (paused()) {
      pauseRequested.set(false);
    } else {
      pauseRequested.set(false);
      if (stageSuccess) {
        notify(
          t("notifications.ocr_title"),
          t("notifications.ocr_body", { count: lastDocumentCount }),
        );
        maybeAfterFinish();
      }
    }
  };

  const runOcr = async (resume = false) => {
    if (working()) return;
    if (!resume && files().length === 0 && readyFiles().length === 0) return;
    const output = outputDir().trim();
    if (!(await api.isDir(output))) {
      await showAlert(t("messages.no_output_folder"), t("messages.no_output_folder_detail"));
      return;
    }
    if (hasDocuments() && outputPaths().length === 0) {
      const answer = await askConfirm({
        title: t("messages.replace_result"),
        message: t("messages.replace_result_detail"),
        actions: [
          { id: "cancel", label: t("common.no") },
          { id: "yes", label: t("common.yes"), primary: true },
        ],
      });
      if (answer !== "yes") return;
    }
    if (!batch() && files().length > 50) batch.set(true);
    clearResultState();
    paused.set(false);
    pausedMode.set("ocr");
    pauseRequested.set(false);
    queueDone.set(0);
    const totalItems = readyFiles().length > 0 ? readyFiles().length : files().length;
    queueTotal.set(totalItems);
    queueLabelSpec.set({ key: "main.queue", params: { current: 0, total: totalItems } });
    queueEta.set("");
    queueTooltip.set("");
    progressIndeterminate.set(true);
    progressValue.set(0);
    setProgressLabel("progress.prepare");
    setMetricsLabelRaw("");
    activeRun.set("ocr");
    setWorkflowStep(0);
    setStageStatus(
      readyFiles().length > 0 ? "main.stage_importing" : "main.stage_ocr",
      undefined,
      "working",
    );
    const name = filename().trim() || t("main.untitled");
    const ready = readyFiles().length > 0;
    const inputs = ready ? [...readyFiles()] : files().map((entry) => entry.path);
    await api.clearPauseFlag();
    const handle = api.run(
      runOptions("ocr", inputs, ready, resume, pauseFlagPath(), name),
    );
    runHandle = handle;
    let payload: RunResult;
    try {
      payload = await handle.promise;
    } catch (error) {
      payload = { ok: false, error: String(error) };
    }
    handleOcrResult(payload);
    handleOcrFinished();
  };

  const handleEditResult = (payload: RunResult) => {
    if (payload.error && payload.ok !== true) {
      stageSuccess = false;
      setProgressLabel("messages.error");
      setStageStatus("messages.stage_edit_failed", undefined, "error");
      setWorkflowStep(1, [0]);
      if (!closing) void showAlert(t("messages.edit_failed"), payload.error);
      return;
    }
    edited.set(true);
    stageSuccess = true;
    progressIndeterminate.set(false);
    progressValue.set(100);
    const maxQueue = Math.max(1, queueTotal());
    queueTotal.set(maxQueue);
    queueDone.set(maxQueue);
    queueLabelSpec.set({ key: "main.edit_queue", params: { current: maxQueue, total: maxQueue } });
    queueEta.set("");
    setProgressLabel("messages.stage_edit_done");
    setStageStatus("messages.stage_edit_done", undefined, "ok");
    setWorkflowStep(2, [0, 1]);
  };

  const runEdit = async () => {
    if (!hasDocuments() || edited() || !settings().fix_flow || working()) return;
    activeRun.set("edit");
    stageSuccess = false;
    progressIndeterminate.set(true);
    progressValue.set(0);
    setProgressLabel("messages.stage_edit_running");
    setStageStatus("messages.stage_edit_running", undefined, "working");
    setWorkflowStep(1, [0]);
    const name = filename().trim() || t("main.untitled");
    const handle = api.run(runOptions("edit", [], false, false, null, name));
    runHandle = handle;
    let payload: RunResult;
    try {
      payload = await handle.promise;
    } catch (error) {
      payload = { ok: false, error: String(error) };
    }
    handleEditResult(payload);
    activeRun.set(null);
    runHandle = null;
    if (stageSuccess) {
      notify(t("notifications.edit_title"), t("notifications.edit_body"));
      maybeAfterFinish();
    }
  };

  const handleExportResult = (payload: RunResult) => {
    if (payload.error && payload.ok !== true) {
      stageSuccess = false;
      setProgressLabel("messages.error");
      if (!closing) void showAlert(t("messages.error"), payload.error);
      return;
    }
    stageSuccess = true;
    const paths = payload.paths ?? [];
    outputPaths.set(paths);
    progressIndeterminate.set(false);
    progressValue.set(100);
    setProgressLabel("common.ready");
    setMetricsLabel("messages.export_saved", { count: paths.length });
    setStageStatus(
      "messages.stage_exported",
      { count: paths.length, paths: paths.slice(0, 3).join(", ") },
      "ok",
    );
    setWorkflowStep(-1, [0, 1, 2]);
  };

  const reexport = async () => {
    if (working()) return;
    if (!hasDocuments()) {
      await showAlert(t("messages.error"), t("messages.no_result"));
      return;
    }
    activeRun.set("export");
    stageSuccess = false;
    progressIndeterminate.set(true);
    progressValue.set(0);
    setProgressLabel("messages.export_progress");
    const name = filename().trim() || t("main.untitled");
    const handle = api.run(runOptions("export", [], false, false, null, name));
    runHandle = handle;
    let payload: RunResult;
    try {
      payload = await handle.promise;
    } catch (error) {
      payload = { ok: false, error: String(error) };
    }
    handleExportResult(payload);
    activeRun.set(null);
    runHandle = null;
    if (stageSuccess) {
      notify(
        t("notifications.export_title"),
        t("notifications.export_body", { count: outputPaths().length }),
      );
      maybeAfterFinish();
    }
  };

  const togglePause = async () => {
    if (activeRun() === "full") {
      pauseRequested.set(true);
      await api.setPauseFlag();
      setProgressLabel("messages.pausing");
      return;
    }
    if (activeRun() === "ocr" && readyFiles().length === 0) {
      pauseRequested.set(true);
      pausedMode.set("ocr");
      await api.setPauseFlag();
      setProgressLabel("messages.pausing");
      return;
    }
    if (paused()) {
      paused.set(false);
      pauseRequested.set(false);
      await api.clearPauseFlag();
      if (pausedMode() === "full") await runAll(true);
      else await runOcr(true);
    }
  };

  const applySettings = async (next: Settings, save = true) => {
    applyTheme(next.theme);
    settings.set(next);
    if (save) await saveSettings(next);
  };

  const updateAutoTitle = () => {
    const singleReady = readyFiles();
    const singleFiles = files();
    const single = singleReady.length > 0 ? singleReady : singleFiles;
    let nextAutoTitle: string | null = null;
    if (single.length === 1) {
      nextAutoTitle = singleReady.length > 0 ? stemOf(singleReady[0]) : singleFiles[0].stem;
    }
    const currentMetadata = metadata();
    if (nextAutoTitle && (!currentMetadata.title || currentMetadata.title === autoTitle)) {
      metadata.set({ ...currentMetadata, title: nextAutoTitle });
      autoTitle = nextAutoTitle;
    } else if (autoTitle && currentMetadata.title === autoTitle) {
      metadata.set({ ...currentMetadata, title: "" });
      autoTitle = null;
    }
  };

  const setFiles = async (paths: string[]) => {
    let collected;
    try {
      collected = await api.collectFiles(paths);
    } catch (error) {
      await showAlert(t("messages.error"), String(error));
      return;
    }
    files.set(collected.files);
    selectedFiles.set([]);
    fileAnchor = null;
    updateAutoTitle();
    const nextAuto = collected.auto_filename || "";
    const current = filename().trim();
    if (!current || current === autoFilename) {
      filename.set(nextAuto);
      autoFilename = nextAuto || null;
    }
    setWorkflowStep(0);
  };

  const chooseFiles = async () => {
    if (working()) return;
    const paths = await api.pickFiles(t, homeDirectory());
    if (paths.length > 0) await setFiles(paths);
  };

  const chooseFolder = async () => {
    if (working()) return;
    const paths = await api.pickDirectory(t, homeDirectory(), t("dialogs.choose_folder"));
    if (paths.length > 0) await setFiles(paths);
  };

  const chooseOutput = async () => {
    if (working()) return;
    const paths = await api.pickDirectory(t, outputDir().trim() || homeDirectory(), t("dialogs.output_folder"));
    if (paths.length > 0) {
      outputDir.set(paths[0]);
      await saveOutputDir(paths[0]);
    }
  };

  const handleFileSelect = (id: string, modifiers: Modifiers) => {
    const current = selectedFiles();
    const items = files().map((entry) => entry.path);
    if (modifiers.shift && fileAnchor && items.includes(fileAnchor)) {
      const from = items.indexOf(fileAnchor);
      const to = items.indexOf(id);
      const [start, end] = from <= to ? [from, to] : [to, from];
      selectedFiles.set(items.slice(start, end + 1));
      return;
    }
    if (modifiers.control || modifiers.platform) {
      selectedFiles.set(
        current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
      );
    } else {
      selectedFiles.set([id]);
    }
    fileAnchor = id;
  };

  const removeSelectedFiles = async () => {
    if (working()) return;
    const selected = selectedFiles();
    if (selected.length === 0) return;
    const remaining = files().filter((entry) => !selected.includes(entry.path));
    await setFiles(remaining.map((entry) => entry.path));
  };

  const clearFiles = async () => {
    if (working()) return;
    await setFiles([]);
  };

  const handleReadySelect = (id: string, modifiers: Modifiers) => {
    const current = selectedReady();
    if (modifiers.shift && readyAnchor && readyFiles().includes(readyAnchor)) {
      const items = readyFiles();
      const from = items.indexOf(readyAnchor);
      const to = items.indexOf(id);
      const [start, end] = from <= to ? [from, to] : [to, from];
      selectedReady.set(items.slice(start, end + 1));
      return;
    }
    if (modifiers.control || modifiers.platform) {
      selectedReady.set(
        current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
      );
    } else {
      selectedReady.set([id]);
    }
    readyAnchor = id;
  };

  const applyReadyMetadata = async (path: string) => {
    const inspected = await api.inspectMetadata(path).catch(() => null);
    if (!inspected || !inspected.found || !inspected.metadata) return;
    const next = metadataFromPartial(inspected.metadata);
    metadata.set(next);
    autoTitle = next.title || null;
    const filenameNext = safeStem(next.title || stemOf(path));
    const current = filename().trim();
    if (!current || current === autoFilename) {
      filename.set(filenameNext);
      autoFilename = filenameNext;
    }
  };

  const setReadyFiles = async (paths: string[]) => {
    const current = [...readyFiles()];
    const known = new Set(current.map((path) => path.replace(/\/+$/, "")));
    for (const raw of paths) {
      const path = raw.replace(/\/+$/, "");
      const lower = path.toLowerCase();
      if (!(lower.endsWith(".html") || lower.endsWith(".htm") || lower.endsWith(".dclg"))) continue;
      if (!(await api.isFile(path))) continue;
      if (known.has(path)) continue;
      current.push(path);
      known.add(path);
    }
    readyFiles.set(current);
    if (current.length === 1) await applyReadyMetadata(current[0]);
    if (current.length > 0) setWorkflowStep(1, [0]);
  };

  const chooseReadyFiles = async () => {
    if (working()) return;
    const paths = await api.pickReadyFiles(t, homeDirectory());
    if (paths.length > 0) await setReadyFiles(paths);
  };

  const removeSelectedReady = () => {
    if (working()) return;
    const selected = selectedReady();
    if (selected.length === 0) return;
    readyFiles.set(readyFiles().filter((path) => !selected.includes(path)));
    selectedReady.set([]);
    readyAnchor = null;
  };

  const clearReady = () => {
    if (working()) return;
    readyFiles.set([]);
    selectedReady.set([]);
    readyAnchor = null;
    setWorkflowStep(0);
  };

  const chooseSession = async () => {
    const paths = await api.pickDirectory(t, homeDirectory(), t("dialogs.choose_session"));
    if (paths.length === 0) return;
    const inspected = await api.sessionInspect(paths[0]).catch(() => null);
    if (!inspected || !inspected.found) {
      await showAlert(t("main.session_none_title"), t("main.session_none_detail"));
      return;
    }
    sessionInfo.set(inspected);
    sessionArchivedFolder.set("");
    const output = inspected.output_root || outputDir();
    outputDir.set(output);
    await saveOutputDir(output);
  };

  const resumeSession = async () => {
    const current = sessionInfo();
    if (!current) return;
    const output = current.output_root || outputDir();
    outputDir.set(output);
    await saveOutputDir(output);
    await runOcr(true);
  };

  const loadSessionAsReady = async () => {
    const current = sessionInfo();
    if (!current) return;
    const paths = current.html_paths ?? [];
    if (paths.length === 0) return;
    tab.set("ready");
    await setReadyFiles(paths);
    const archived = await api
      .sessionArchive(current.root || outputDir().trim())
      .catch(() => null);
    sessionInfo.set(null);
    sessionArchivedFolder.set(archived?.archived || "");
  };

  const openMetadata = () => {
    if (working()) {
      void showAlert(t("messages.server_busy"), t("messages.server_busy_detail"));
      return;
    }
    dialog.set("metadata");
  };

  const handleMetadataSave = (next: DocumentMetadata) => {
    metadata.set(next);
    autoTitle = next.title === autoTitle ? next.title : null;
  };

  const updateMetadataKind = (kind: string) => {
    metadata.set({ ...metadata(), kind });
  };

  const openSettings = () => {
    if (working()) {
      void showAlert(t("messages.server_busy"), t("messages.server_busy_detail"));
      return;
    }
    dialog.set("settings");
  };

  const copyResult = async () => {
    try {
      await api.copyText(lastMarkdown || result());
    } catch (error) {
      void showAlert(t("messages.error"), String(error));
    }
  };

  const openLastFile = async () => {
    const paths = outputPaths();
    if (paths.length === 0) return;
    try {
      await api.openPath(paths[paths.length - 1]);
    } catch (error) {
      void showAlert(t("messages.error"), String(error));
    }
  };

  const openOutputFolder = async () => {
    try {
      await api.openPath(outputDir().trim());
    } catch (error) {
      void showAlert(t("messages.error"), String(error));
    }
  };

  const handleDrop = async (event: {
    uris: string[];
    mimeTypes: string[];
    files: { file: File | null; name: string; type: string; size: number; status: "read" | "tooLarge" }[];
  }) => {
    dropActive.set(false);
    if (working()) {
      await showAlert(t("messages.server_busy"), t("messages.server_busy_detail"));
      return;
    }
    const paths = event.uris
      .map(uriToPath)
      .filter((path): path is string => typeof path === "string" && path.length > 0);
    if (paths.length === 0) return;
    const allReady = paths.every((path) => /\.(html?|dclg)$/i.test(path));
    if (tab() === "ready" || allReady) await setReadyFiles(paths);
    else await setFiles(paths);
  };

  const offerRecoveryOnStart = async () => {
    const output = outputDir().trim();
    if (!(await api.isDir(output))) return;
    const workflowInfo = await api.workflowInspect(output).catch(() => null);
    if (workflowInfo && workflowInfo.exists && !working()) {
      const stage = String(workflowInfo.stage ?? "?");
      const count = Number(workflowInfo.files ?? 0);
      const answer = await askConfirm({
        title: t("main.workflow_resume_title"),
        message: t("main.workflow_resume_question", { stage, files: count }),
        actions: [
          { id: "cancel", label: t("common.no") },
          { id: "yes", label: t("common.yes"), primary: true },
        ],
      });
      if (answer === "yes") await runAll(true);
      else await api.workflowClear(output).catch(() => undefined);
      return;
    }
    const session = await api.sessionInspect(output).catch(() => null);
    if (!session || !session.found || working()) return;
    const summary = session.summary ?? { files: 0, complete: 0, pages: 0 };
    const answer = await askConfirm({
      title: t("main.recover_title"),
      message: t("main.recover_question", {
        files: summary.files,
        pages: summary.pages,
        log: session.log_path || "",
      }),
      actions: [
        { id: "resume", label: t("main.recover_resume"), primary: true },
        { id: "restore", label: t("main.recover_restore") },
        { id: "discard", label: t("main.recover_discard"), danger: true },
      ],
    });
    if (answer === "resume") {
      tab.set("ocr");
      if (session.source) filename.set(safeStem(stemOf(session.source)));
      await runOcr(true);
    } else if (answer === "restore") {
      const paths = session.html_paths ?? [];
      if (paths.length === 0) return;
      tab.set("ready");
      await setReadyFiles(paths);
      if (session.source && !filename().trim()) {
        filename.set(safeStem(stemOf(session.source)));
      }
      await api.sessionArchive(session.root || output).catch(() => null);
    } else if (answer === "discard") {
      await api.sessionDiscard(output).catch(() => null);
    }
  };

  const boot = async () => {
    let payload = DEFAULT_INFO;
    try {
      payload = await api.info();
    } catch {
      payload = DEFAULT_INFO;
    }
    info.set(payload);
    const loaded = await loadSettings(payload);
    applyTheme(loaded.theme);
    settings.set(loaded);
    afterFinish.set(await loadAfterFinish());
    const remembered = await loadOutputDir();
    const home = homeDirectory();
    let chosen = "";
    if (remembered && (await api.isDir(remembered))) chosen = remembered;
    else {
      const downloads = joinPath(home, "Downloads");
      if (await api.isDir(downloads)) chosen = downloads;
      else chosen = home || joinPath(process.dataDir || ".", "output");
    }
    outputDir.set(chosen);
    if (process.env.SKANLLM_NO_SETUP !== "1" && (await needsFirstTimeSetup())) {
      dialog.set("setup");
      return;
    }
    if (process.env.SKANLLM_NO_RECOVERY !== "1") {
      await offerRecoveryOnStart();
    }
  };

  const handleCloseRequest = async () => {
    if (closing) return;
    if (working()) {
      const answer = await askConfirm({
        title: t("messages.close_working"),
        message: t("messages.close_working_detail"),
        actions: [
          { id: "cancel", label: t("common.no") },
          { id: "yes", label: t("common.yes"), primary: true },
        ],
      });
      if (answer !== "yes") return;
      closing = true;
      if (runHandle) runHandle.kill();
      if (winRef) winRef.close();
      else process.exit(0);
      return;
    }
    if (hasDocuments() && outputPaths().length === 0) {
      const answer = await askConfirm({
        title: t("messages.unsaved_result"),
        message: t("messages.unsaved_result_detail"),
        actions: [
          { id: "cancel", label: t("common.no") },
          { id: "yes", label: t("common.yes"), primary: true },
        ],
      });
      if (answer !== "yes") return;
    }
    closing = true;
    if (winRef) winRef.close();
    else process.exit(0);
  };

  const handleSetupSave = (next: Settings) => {
    void applySettings(next, true);
    setStageStatus("main.setup_complete", undefined, "ok");
  };

  const closeSetup = () => {
    void markSetupDone();
    dialog.set(null);
  };

  if (!bootStarted) {
    bootStarted = true;
    void boot();
  }

  keymap.bind(
    {
      "mod+o": () => {
        if (!working()) void chooseFiles();
      },
      "mod+enter": () => {
        if (runAllEnabled()) void runAll();
      },
      "mod+,": openSettings,
    },
    { scope: "app" },
  );

  const fileItems = () => files().map((entry) => ({ id: entry.path, label: entry.name }));
  const readyItems = () => readyFiles().map((path) => ({ id: path, label: basename(path) }));
  const formLabelWidth = 132;

  return (
    <Window
      id="main"
      title={`skanLLM ${info().version}`}
      defaultSize={{ width: 1440, height: 900 }}
      minSize={{ width: 980, height: 680 }}
      defaultPosition="center"
      closeOnPress={false}
      onClosePress={() => {
        void handleCloseRequest();
      }}
      ref={(node) => {
        winRef = node;
      }}
    >
      <View class="flex-1 bg-[#f4f1ea] dark:bg-[#151814]" style={{ flex: 1 }}>
        <View class="flex-1 gap-2.5 p-3">
          {/* Header */}
          <View class="flex-row items-center gap-2">
            <Text class="text-[19px] font-bold text-[#20251f] dark:text-[#e8e6df]">skanllm</Text>
            <View style={{ width: 8 }} />
            <Each of={[0, 1, 2]} key="index">
              {(index) => {
                const i = index();
                const state = stepState(i);
                return (
                  <View
                    style={stepStyle(state)}
                    class="rounded-[10px] border px-2.5 py-0.5"
                    testID={`workflow-step-${i}`}
                  >
                    <Text
                      class={`text-[12px] ${state === "active" ? "font-bold" : ""}`}
                      style={{ color: stepStyle(state).color }}
                    >
                      {t(STEP_KEYS[i])}
                    </Text>
                  </View>
                );
              }}
            </Each>
            <View class="flex-1" />
            <View
              class="min-w-[220px] max-w-[420px] rounded-[10px] border border-[#c7d8e8] dark:border-[#334c61] bg-[#e6eef6] dark:bg-[#1f2d3a] px-2.5 py-0.5"
              tooltip={tooltipNode(settingsSummary(settings(), info()))}
            >
              <Text class="text-[13px] font-semibold text-[#24475f] dark:text-[#b9d6ee]">
                {modelLabel(settings(), info())}
              </Text>
            </View>
            <QtButton
              label={t("common.settings")}
              tooltip={t("common.settings_help")}
              disabled={working()}
              onPress={openSettings}
              testID="settings-button"
            />
          </View>

          {/* Body: left 3 / right 2 */}
          <View class="flex-1 flex-row gap-3">
            <View style={{ flex: 3, minWidth: 0 }} class="gap-2.5">
              <Scroll style={{ flex: 1 }}>
                <View class="gap-2.5">
                  <GroupBox
                    title={t("main.inputs")}
                    dropActive={dropActive()}
                    testID="inputs-group"
                    onFileDragEnter={(event) => {
                      if (event.uris.length > 0 && !working()) dropActive.set(true);
                    }}
                    onFileDragLeave={() => dropActive.set(false)}
                    onFileDrop={(event) => {
                      void handleDrop(event);
                    }}
                  >
                    <View class="gap-2">
                      <Tabs class="flex-row gap-0.5" indicatorClass="bottom-0 h-[2px] bg-[#2b5f94] dark:bg-[#4f86c6]">
                        <Tab
                          selected={tab() === "ocr"}
                          onPress={() => tab.set("ocr")}
                          class="group rounded-t-[6px] border border-b-0 border-[#d8d2c4] dark:border-[#353b32] bg-[#ebe6da] dark:bg-[#232821] px-2.5 py-1.5 hover:bg-[#f3efe5] dark:hover:bg-[#2a3028]"
                          selectedStyle={{
                            backgroundColor: currentPalette().groupBg,
                            borderTopWidth: 2,
                            borderTopColor: currentPalette().primaryBg,
                          }}
                          testID="tab-ocr"
                        >
                          <Text class="text-[13px] text-[#4f493d] dark:text-[#b9b4a7] group-selected:text-[#20251f] dark:group-selected:text-[#e8e6df]">
                            {t("main.tab_ocr")}
                          </Text>
                        </Tab>
                        <Tab
                          selected={tab() === "ready"}
                          onPress={() => tab.set("ready")}
                          class="group rounded-t-[6px] border border-b-0 border-[#d8d2c4] dark:border-[#353b32] bg-[#ebe6da] dark:bg-[#232821] px-2.5 py-1.5 hover:bg-[#f3efe5] dark:hover:bg-[#2a3028]"
                          selectedStyle={{
                            backgroundColor: currentPalette().groupBg,
                            borderTopWidth: 2,
                            borderTopColor: currentPalette().primaryBg,
                          }}
                          testID="tab-ready"
                        >
                          <Text class="text-[13px] text-[#4f493d] dark:text-[#b9b4a7] group-selected:text-[#20251f] dark:group-selected:text-[#e8e6df]">
                            {t("main.tab_ready")}
                          </Text>
                        </Tab>
                        <Tab
                          selected={tab() === "session"}
                          onPress={() => tab.set("session")}
                          class="group rounded-t-[6px] border border-b-0 border-[#d8d2c4] dark:border-[#353b32] bg-[#ebe6da] dark:bg-[#232821] px-2.5 py-1.5 hover:bg-[#f3efe5] dark:hover:bg-[#2a3028]"
                          selectedStyle={{
                            backgroundColor: currentPalette().groupBg,
                            borderTopWidth: 2,
                            borderTopColor: currentPalette().primaryBg,
                          }}
                          testID="tab-session"
                        >
                          <Text class="text-[13px] text-[#4f493d] dark:text-[#b9b4a7] group-selected:text-[#20251f] dark:group-selected:text-[#e8e6df]">
                            {t("main.tab_session")}
                          </Text>
                        </Tab>
                      </Tabs>

                      <View class="min-h-[260px] flex-1 gap-2 rounded-b-[7px] rounded-tr-[7px] border border-[#d8d2c4] dark:border-[#353b32] bg-[#fffdf8] dark:bg-[#1d211c] p-2">
                        {tab() === "ocr" ? (
                          <View class="flex-1 gap-2">
                            <HintList
                              items={fileItems()}
                              selected={selectedFiles()}
                              onSelect={handleFileSelect}
                              hint={t("main.drop_empty")}
                              testID="file-list"
                            />
                            <View style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                              <QtButton
                                label={t("main.choose_files")}
                                tooltip={t("main.choose_files_help")}
                                disabled={working()}
                                onPress={() => void chooseFiles()}
                                testID="choose-files"
                              />
                              <QtButton
                                label={t("main.choose_folder")}
                                disabled={working()}
                                onPress={() => void chooseFolder()}
                              />
                              <QtButton
                                label={t("main.remove")}
                                disabled={working()}
                                onPress={() => void removeSelectedFiles()}
                              />
                              <QtButton
                                label={t("main.clear")}
                                disabled={working()}
                                onPress={() => void clearFiles()}
                              />
                            </View>
                          </View>
                        ) : tab() === "ready" ? (
                          <View class="flex-1 gap-2">
                            <HintList
                              items={readyItems()}
                              selected={selectedReady()}
                              onSelect={handleReadySelect}
                              hint={t("main.ready_empty")}
                              testID="ready-list"
                            />
                            <View style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                              <View style={{ gridColumn: "span 2" }}>
                                <QtButton
                                  label={t("main.ready_add")}
                                  disabled={working()}
                                  onPress={() => void chooseReadyFiles()}
                                  class="w-full"
                                />
                              </View>
                              <QtButton
                                label={t("main.remove")}
                                disabled={working()}
                                onPress={removeSelectedReady}
                              />
                              <QtButton
                                label={t("main.clear")}
                                disabled={working()}
                                onPress={clearReady}
                              />
                            </View>
                          </View>
                        ) : (
                          <View class="flex-1 gap-2">
                            <Text class="text-[13px] leading-[18px] text-[#20251f] dark:text-[#e8e6df]">
                              {t("main.session_hint")}
                            </Text>
                            <Text class="text-[13px] leading-[18px] text-[#20251f] dark:text-[#e8e6df]">
                              {sessionStatusText()}
                            </Text>
                            <QtButton
                              label={t("main.session_choose")}
                              disabled={working()}
                              onPress={() => void chooseSession()}
                            />
                            <QtButton
                              label={t("main.session_resume")}
                              disabled={working() || !sessionCanResume()}
                              onPress={() => void resumeSession()}
                            />
                            <QtButton
                              label={t("main.session_ready")}
                              disabled={working() || !sessionCanReady()}
                              onPress={() => void loadSessionAsReady()}
                            />
                          </View>
                        )}
                      </View>
                      <Text class="text-[12px] leading-[17px] text-[#6a6356] dark:text-[#a09a8c]">
                        {t("main.inputs_help")}
                      </Text>
                    </View>
                  </GroupBox>

                  <GroupBox title={t("main.export")} testID="export-group">
                    <View class="gap-2">
                      <FieldRow label={t("main.format")} labelWidth={formLabelWidth}>
                        <QtSelect
                          items={formatOptions()}
                          value={format()}
                          onChange={format.set}
                          disabled={working()}
                          accessibilityLabel={t("main.format")}
                          testID="format-select"
                        />
                      </FieldRow>
                      <FieldRow label={t("main.mode")} labelWidth={formLabelWidth}>
                        <QtCheckbox
                          checked={batch()}
                          onChange={batch.set}
                          label={t("main.batch")}
                          disabled={working()}
                          testID="batch-checkbox"
                        />
                      </FieldRow>
                      <FieldRow label={t("main.name")} labelWidth={formLabelWidth}>
                        <QtInput
                          value={filename()}
                          onChange={(value) => {
                            filename.set(value);
                            autoFilename = null;
                          }}
                          disabled={working() || batch()}
                          testID="filename-input"
                        />
                      </FieldRow>
                      <FieldRow label={t("main.metadata")} labelWidth={formLabelWidth}>
                        <View class="flex-row items-center gap-2">
                          <View class="flex-1">
                            <QtSelect
                              items={metadataTypeOptions()}
                              value={metadata().kind}
                              onChange={updateMetadataKind}
                              disabled={working()}
                              accessibilityLabel={t("metadata.type")}
                              testID="metadata-type"
                            />
                          </View>
                          <QtButton
                            label={t("main.metadata_edit")}
                            disabled={working()}
                            onPress={openMetadata}
                            testID="metadata-edit"
                          />
                        </View>
                      </FieldRow>
                      <FieldRow label={t("main.output_folder")} labelWidth={formLabelWidth}>
                        <View class="flex-row items-center gap-2">
                          <View class="flex-1">
                            <QtInput value={outputDir()} readonly testID="output-dir" />
                          </View>
                          <QtButton
                            label={t("common.change")}
                            disabled={working()}
                            onPress={() => void chooseOutput()}
                            testID="output-change"
                          />
                        </View>
                      </FieldRow>
                      <Text class="text-[12px] leading-[17px] text-[#6a6356] dark:text-[#a09a8c]">
                        {metadataSummary(t, metadata())}
                      </Text>
                      <Text class="text-[12px] leading-[17px] text-[#6a6356] dark:text-[#a09a8c]">
                        {formatHelp()}
                      </Text>
                    </View>
                  </GroupBox>

                  <Text class="text-[12px] leading-[17px] text-[#6a6356] dark:text-[#a09a8c]">
                    {t("main.workflow_hint")}
                  </Text>
                </View>
              </Scroll>

              <View class="flex-row items-center gap-2">
                <QtButton
                  label={t("main.run_all")}
                  primary
                  tooltip={t("main.run_all_help")}
                  disabled={!runAllEnabled()}
                  onPress={() => void runAll()}
                  testID="run-all"
                />
                <View class="flex-1" />
                <QtButton
                  label={t("main.run_edit")}
                  tooltip={editTooltip()}
                  disabled={!editEnabled()}
                  onPress={() => void runEdit()}
                  testID="run-edit"
                />
                <QtButton
                  label={t("main.export_action")}
                  tooltip={t("messages.stage_export_help")}
                  disabled={!reexportEnabled()}
                  onPress={() => void reexport()}
                  testID="reexport"
                />
                <QtButton
                  label={runButtonText()}
                  tooltip={t("main.run_help")}
                  disabled={!runEnabled()}
                  onPress={() => void runOcr()}
                  testID="run-ocr"
                />
              </View>
              <View
                style={stageStyle(stageStatus().tone)}
                class="rounded-[7px] border px-2 py-1"
                testID="stage-status"
              >
                <Text class="text-[13px]" style={{ color: stageStyle(stageStatus().tone).color }}>
                  {stageStatusText()}
                </Text>
              </View>
            </View>

            <View style={{ flex: 2, maxWidth: 820, minWidth: 0 }} class="gap-2.5">
              <GroupBox title={t("main.progress")} testID="progress-group">
                <View class="gap-2">
                  <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{textOf(progressLabel())}</Text>
                  <QtProgress
                    value={progressValue()}
                    indeterminate={progressIndeterminate()}
                    accessibilityLabel={t("main.progress")}
                    testID="progress-bar"
                  />
                  <Text class="text-[12px] text-[#6a6356] dark:text-[#a09a8c]">{textOf(metricsLabel())}</Text>
                  <View class="flex-row items-center gap-2">
                    <View tooltip={tooltipNode(queueTooltip())}>
                      <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{textOf(queueLabelSpec())}</Text>
                    </View>
                    <View class="flex-1" />
                    <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{queueEta()}</Text>
                  </View>
                  <QtProgress value={queuePercent()} queue testID="queue-bar" />
                  <View class="flex-row justify-end">
                    <QtButton
                      label={pauseLabel()}
                      tooltip={t("main.pause_help")}
                      disabled={!pauseEnabled()}
                      onPress={() => void togglePause()}
                      testID="pause-button"
                    />
                  </View>
                  <View class="flex-row items-center gap-2">
                    <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{t("main.after_finish")}</Text>
                    <View class="flex-1">
                      <QtSelect
                        items={afterFinishOptions()}
                        value={afterFinish()}
                        onChange={(value) => {
                          afterFinish.set(value);
                          void saveAfterFinish(value);
                        }}
                        accessibilityLabel={t("main.after_finish")}
                        tooltip={t("main.after_finish_help")}
                      />
                    </View>
                  </View>
                </View>
              </GroupBox>

              <GroupBox title={t("main.result")} class="flex-1" testID="result-group">
                <View class="flex-1 gap-2">
                  <QtInput
                    value={result()}
                    readonly
                    multiline
                    placeholder={t("main.result_placeholder")}
                    testID="result-text"
                    style={{ flex: 1 }}
                    class="flex-1"
                  />
                  <View class="flex-row items-center gap-2">
                    <QtButton label={t("common.copy")} onPress={() => void copyResult()} />
                    <QtButton label={t("main.open_file")} onPress={() => void openLastFile()} />
                    <QtButton label={t("main.open_folder")} onPress={() => void openOutputFolder()} />
                    <View class="flex-1" />
                  </View>
                </View>
              </GroupBox>
            </View>
          </View>
        </View>

        <If when={dialog() === "metadata"}>
          <MetadataDialog
            open={true}
            onClose={() => dialog.set(null)}
            t={t}
            metadata={metadata()}
            defaultTitle={files().length === 1 ? files()[0].stem : ""}
            onSave={handleMetadataSave}
          />
        </If>
        <If when={dialog() === "settings"}>
          <SettingsDialog
            open={dialog() === "settings" && !modelsOpen() && pendingFixes() === null}
            onClose={() => dialog.set(null)}
            t={t}
            settings={settings()}
            info={info()}
            onSave={(next) => {
              void applySettings(next, true);
            }}
            ask={askConfirm}
            onAlert={(title, message) => {
              void showAlert(title, message);
            }}
            onEditFixes={(fixes, apply) => {
              pendingFixes.set({ fixes, apply });
            }}
            onManageModels={() => modelsOpen.set(true)}
          />
        </If>
        <If when={dialog() === "setup"}>
          <FirstRunDialog
            open={dialog() === "setup" && !modelsOpen()}
            onClose={closeSetup}
            t={t}
            settings={settings()}
            info={info()}
            onSave={handleSetupSave}
            ask={askConfirm}
            onAlert={(title, message) => {
              void showAlert(title, message);
            }}
            onManageModels={() => modelsOpen.set(true)}
          />
        </If>
        <If when={modelsOpen()}>
          <ModelManagerDialog
            open={modelsOpen()}
            onClose={() => modelsOpen.set(false)}
            t={t}
            ask={askConfirm}
            onAlert={(title, message) => {
              void showAlert(title, message);
            }}
          />
        </If>
        <If when={pendingFixes()}>
          {(value) => (
            <FixesDialog
              open={true}
              onClose={() => pendingFixes.set(null)}
              t={t}
              fixes={value().fixes}
              onSave={(next) => {
                const pending = pendingFixes();
                if (pending) pending.apply(next);
                pendingFixes.set(null);
              }}
            />
          )}
        </If>
        <ConfirmDialog options={confirmOptions()} onAction={handleConfirmAction} t={t} />
      </View>
    </Window>
  );
}

export { App };
