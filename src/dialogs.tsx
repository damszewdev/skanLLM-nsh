import { Scroll, Text, View, openUrl, signal } from "nsh";
import { Button } from "nsh/base";
import type { DocumentMetadata, Fixes, InfoPayload, ModelEntry, Settings, ThemePreference } from "./types";
import type { Translate } from "./i18n";
import { api, homeDirectory } from "./api";
import { applyTheme } from "./theme";
import {
  AFTER_FINISH_OPTIONS,
  FIX_GROUPS,
  FIX_KEYS,
  METADATA_TYPES,
  defaultFixes,
  defaultModel,
  defaultSettings,
  editorLabel,
  engineLabel,
  safeStem,
  settingsSummary,
} from "./settings";
import {
  DialogBox,
  FieldRow,
  GroupBox,
  Option,
  QtButton,
  QtCheckbox,
  QtInput,
  QtRadio,
  QtSelect,
  tooltipNode,
} from "./ui";

export interface ConfirmAction {
  id: string;
  label: string;
  primary?: boolean;
  danger?: boolean;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  actions: ConfirmAction[];
}

export function ConfirmDialog(props: {
  options: ConfirmOptions | null;
  onAction: (id: string) => void;
  t: Translate;
}) {
  return (
    <DialogBox
      open={props.options !== null}
      onClose={() => props.onAction("")}
      title={props.options?.title ?? ""}
      width={520}
      height={300}
      testID="confirm-dialog"
      footer={() => (
        <View class="flex-1 flex-row justify-end gap-2">
          {(props.options?.actions ?? []).map((action) => (
            <QtButton
              label={action.label}
              primary={action.primary}
              onPress={() => props.onAction(action.id)}
            />
          ))}
        </View>
      )}
    >
      <Text class="text-[13px] leading-[19px] text-[#20251f] dark:text-[#e8e6df]">{props.options?.message ?? ""}</Text>
    </DialogBox>
  );
}

export function MetadataDialog(props: {
  open: boolean;
  onClose: () => void;
  t: Translate;
  metadata: DocumentMetadata;
  defaultTitle: string;
  onSave: (metadata: DocumentMetadata) => void;
}) {
  const initialCover = String(props.metadata.cover || "").trim();
  const initialMode = initialCover.startsWith("file:")
    ? "file"
    : initialCover.startsWith("url:")
      ? "url"
      : "page";
  const kind = signal(props.metadata.kind || "");
  const title = signal(props.metadata.title || props.defaultTitle || "");
  const author = signal(props.metadata.author || "");
  const publisher = signal(props.metadata.publisher || "");
  const year = signal(props.metadata.year || "");
  const identifier = signal(props.metadata.identifier || "");
  const language = signal(props.metadata.language || "pl");
  const coverMode = signal(initialMode);
  const coverPath = signal(initialMode === "file" ? initialCover.slice(5) : "");
  const coverLink = signal(initialMode === "url" ? initialCover.slice(4) : "");

  const pickCover = async () => {
    const paths = await api.pickCover(
      props.t,
      coverPath().trim() || homeDirectory(),
    );
    if (paths.length > 0) coverPath.set(paths[0]);
  };

  const collect = (): DocumentMetadata => {
    let cover = "";
    if (coverMode() === "file") {
      const path = coverPath().trim();
      cover = path ? `file:${path}` : "";
    } else if (coverMode() === "url") {
      const link = coverLink().trim();
      cover = link ? `url:${link}` : "";
    }
    return {
      kind: kind(),
      title: title().trim(),
      author: author().trim(),
      publisher: publisher().trim(),
      year: year().trim(),
      identifier: identifier().trim(),
      language: language().trim() || "pl",
      cover,
    };
  };

  const kindOptions: Option[] = METADATA_TYPES.map((item) => ({
    value: item.value,
    title: props.t(item.labelKey),
  }));

  return (
    <DialogBox
      open={props.open}
      onClose={props.onClose}
      title={props.t("metadata.title")}
      width={620}
      height={680}
      testID="metadata-dialog"
      footer={() => (
        <View class="flex-1 flex-row justify-end gap-2">
          <QtButton label={props.t("common.cancel")} onPress={props.onClose} testID="metadata-cancel" />
          <QtButton
            label={props.t("common.apply")}
            primary
            onPress={() => {
              props.onSave(collect());
              props.onClose();
            }}
            testID="metadata-apply"
          />
        </View>
      )}
    >
      <FieldRow label={props.t("metadata.type")}>
        <QtSelect
          items={kindOptions}
          value={kind()}
          onChange={kind.set}
          accessibilityLabel={props.t("metadata.type")}
          testID="metadata-kind"
        />
      </FieldRow>
      <FieldRow label={props.t("metadata.document_title")}>
        <QtInput value={title()} onChange={title.set} testID="metadata-title" />
      </FieldRow>
      <FieldRow label={props.t("metadata.author")}>
        <QtInput value={author()} onChange={author.set} testID="metadata-author" />
      </FieldRow>
      <FieldRow label={props.t("metadata.publisher")}>
        <QtInput value={publisher()} onChange={publisher.set} testID="metadata-publisher" />
      </FieldRow>
      <FieldRow label={props.t("metadata.year")}>
        <QtInput value={year()} onChange={year.set} testID="metadata-year" />
      </FieldRow>
      <FieldRow label={props.t("metadata.identifier")}>
        <QtInput
          value={identifier()}
          onChange={identifier.set}
          placeholder={props.t("metadata.identifier_placeholder")}
          testID="metadata-identifier"
        />
      </FieldRow>
      <FieldRow label={props.t("metadata.language")}>
        <QtInput value={language()} onChange={language.set} testID="metadata-language" />
      </FieldRow>
      <GroupBox title={props.t("metadata.cover")}>
        <View class="gap-1.5">
          <QtRadio
            checked={coverMode() === "page"}
            onChange={() => coverMode.set("page")}
            label={props.t("metadata.cover_page")}
          />
          <QtRadio
            checked={coverMode() === "file"}
            onChange={() => coverMode.set("file")}
            label={props.t("metadata.cover_file")}
          />
          <View class="flex-row items-center gap-2">
            <View class="flex-1">
              <QtInput
                value={coverPath()}
                onChange={coverPath.set}
                disabled={coverMode() !== "file"}
                testID="metadata-cover-path"
              />
            </View>
            <QtButton
              label={props.t("metadata.cover_browse")}
              disabled={coverMode() !== "file"}
              onPress={pickCover}
            />
          </View>
          <QtRadio
            checked={coverMode() === "url"}
            onChange={() => coverMode.set("url")}
            label={props.t("metadata.cover_url")}
          />
          <QtInput
            value={coverLink()}
            onChange={coverLink.set}
            placeholder="https://..."
            disabled={coverMode() !== "url"}
            testID="metadata-cover-url"
          />
          <Text class="text-[12px] text-[#6a6356] dark:text-[#a09a8c]">{props.t("metadata.cover_note")}</Text>
        </View>
      </GroupBox>
      <Text class="text-[12px] text-[#6a6356] dark:text-[#a09a8c]">{props.t("metadata.note")}</Text>
    </DialogBox>
  );
}

export function FixesDialog(props: {
  open: boolean;
  onClose: () => void;
  t: Translate;
  fixes: Fixes;
  onSave: (fixes: Fixes) => void;
}) {
  const values = signal<Fixes>({ ...props.fixes });
  const setValue = (key: keyof Fixes, checked: boolean) => {
    values.set({ ...values(), [key]: checked });
  };
  const setAll = (checked: boolean) => {
    const next = { ...values() };
    for (const key of FIX_KEYS) next[key] = checked;
    values.set(next);
  };
  return (
    <DialogBox
      open={props.open}
      onClose={props.onClose}
      title={props.t("fixes.title")}
      width={660}
      height={640}
      testID="fixes-dialog"
      footer={() => (
        <View class="flex-1 flex-row items-center gap-2">
          <QtButton label={props.t("fixes.enable_all")} onPress={() => setAll(true)} />
          <QtButton label={props.t("fixes.disable_all")} onPress={() => setAll(false)} />
          <QtButton
            label={props.t("settings.restore_defaults")}
            onPress={() => values.set(defaultFixes())}
          />
          <View class="flex-1" />
          <QtButton label={props.t("common.cancel")} onPress={props.onClose} testID="fixes-cancel" />
          <QtButton
            label={props.t("common.apply")}
            primary
            onPress={() => {
              props.onSave({ ...values() });
              props.onClose();
            }}
            testID="fixes-apply"
          />
        </View>
      )}
    >
      {FIX_GROUPS.map((group) => (
        <GroupBox title={props.t(group.titleKey)}>
          <View class="gap-1">
            {group.items.map((item) => (
              <QtCheckbox
                checked={values()[item.key]}
                onChange={(checked) => setValue(item.key, checked)}
                label={props.t(item.labelKey)}
                tooltip={props.t(item.helpKey)}
              />
            ))}
          </View>
        </GroupBox>
      ))}
    </DialogBox>
  );
}

export function ModelManagerDialog(props: {
  open: boolean;
  onClose: () => void;
  t: Translate;
  ask: (options: ConfirmOptions) => Promise<string>;
  onAlert: (title: string, message: string) => void;
}) {
  const entries = signal<ModelEntry[]>([]);
  const selectedRef = signal("");
  const busy = signal(false);
  const refreshing = signal(false);
  const status = signal("");

  const refresh = async () => {
    if (refreshing()) return;
    refreshing.set(true);
    try {
      const rows = await api.modelsList();
      entries.set(rows);
    } catch (error) {
      status.set(String(error));
    } finally {
      refreshing.set(false);
    }
  };

  refresh();

  const selected = () => entries().find((entry) => entry.reference === selectedRef()) ?? null;

  const start = async (action: "pull" | "rm") => {
    const choice = selected();
    if (!choice || busy()) return;
    if (action === "pull" && choice.license_required && !choice.installed) {
      const answer = await props.ask({
        title: props.t(choice.license_title || "models.ocria_license_title"),
        message: props.t(choice.license_text || "models.ocria_license"),
        actions: [
          { id: "cancel", label: props.t("common.cancel") },
          { id: "yes", label: props.t("common.yes"), primary: true },
        ],
      });
      if (answer !== "yes") return;
    }
    busy.set(true);
    status.set(
      action === "pull"
        ? props.t("models.downloading", { model: choice.reference })
        : props.t("models.deleting", { model: choice.reference }),
    );
    const onLine = (line: string) => {
      status.set(line.slice(0, 240) || props.t("models.working"));
    };
    const result =
      action === "pull"
        ? await api.modelsInstall(choice.reference, onLine)
        : await api.modelsRemove(choice.reference, onLine);
    busy.set(false);
    if (result.ok) {
      status.set(props.t("models.done"));
    } else {
      const message = result.error || props.t("messages.error");
      status.set(message);
      props.onAlert(props.t("models.title"), message);
    }
    await refresh();
  };

  const remove = async () => {
    const choice = selected();
    if (!choice) return;
    const answer = await props.ask({
      title: props.t("models.delete"),
      message: props.t("models.delete_question", { model: choice.reference }),
      actions: [
        { id: "cancel", label: props.t("common.cancel") },
        { id: "yes", label: props.t("models.delete"), primary: true },
      ],
    });
    if (answer === "yes") await start("rm");
  };

  const downloadEnabled = () => {
    const choice = selected();
    return !!choice && !busy() && !choice.installed;
  };
  const deleteEnabled = () => {
    const choice = selected();
    return !!choice && !busy() && choice.installed;
  };
  const refreshEnabled = () => !busy() && !refreshing();

  const headerCell = (label: string, width: number | null) => (
    <View style={width === null ? { flex: 3, minWidth: 0 } : { width, paddingHorizontal: 4 }}>
      <Text class="text-[12px] font-semibold text-[#4f493d] dark:text-[#b9b4a7]">{label}</Text>
    </View>
  );

  return (
    <DialogBox
      open={props.open}
      onClose={() => {
        if (!busy()) props.onClose();
      }}
      title={props.t("models.title")}
      width={760}
      height={460}
      closeOnEscape={!busy()}
      closeOnBackdropPress={!busy()}
      testID="models-dialog"
      footer={() => (
        <View class="flex-1 flex-row items-center gap-2">
          <QtButton
            label={props.t("models.refresh")}
            disabled={!refreshEnabled()}
            testID="models-refresh"
            onPress={() => {
              void refresh();
            }}
          />
          <QtButton
            label={props.t("models.download")}
            disabled={!downloadEnabled()}
            testID="models-download"
            onPress={() => {
              void start("pull");
            }}
          />
          <QtButton
            label={props.t("models.delete")}
            disabled={!deleteEnabled()}
            testID="models-delete"
            onPress={() => {
              void remove();
            }}
          />
          <View class="flex-1" />
          <QtButton
            label={props.t("common.close")}
            disabled={busy()}
            onPress={props.onClose}
            testID="models-close"
          />
        </View>
      )}
    >
      <View class="flex-row border-b border-[#d8d2c4] dark:border-[#353b32] pb-1">
        {headerCell(props.t("models.model"), null)}
        {headerCell(props.t("models.role"), 120)}
        {headerCell(props.t("models.size"), 100)}
        {headerCell(props.t("models.status"), 100)}
      </View>
      <View class="flex-1 overflow-hidden rounded-[5px] border border-[#cfc8b8] dark:border-[#3b4238] bg-white dark:bg-[#1a1e19]">
          <View class="py-0.5">
            {entries().map((row) => {
              const isSelected = selectedRef() === row.reference;
              const roleKey = row.role_key === "ocr" ? "models.role_ocr" : "models.role_editor";
              const statusKey = row.installed ? "models.installed" : "models.missing";
              return (
                <Button
                  onPress={() => selectedRef.set(row.reference)}
                  tooltip={tooltipNode(row.reference)}
                  testID={`model-row-${row.key || row.reference}`}
                  class={`flex-row items-center px-1 py-1 ${
                    isSelected ? "bg-[#dbe9f4] dark:bg-[#263c4f]" : "bg-white dark:bg-[#1a1e19]"
                  }`}
                >
                  <View style={{ flex: 3, minWidth: 0 }}>
                    <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]" style={{ numberOfLines: 1 }}>
                      {row.label || row.model}
                    </Text>
                  </View>
                  <View style={{ width: 120, paddingHorizontal: 4 }}>
                    <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{props.t(roleKey)}</Text>
                  </View>
                  <View style={{ width: 100, paddingHorizontal: 4 }}>
                    <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{row.size}</Text>
                  </View>
                  <View style={{ width: 100, paddingHorizontal: 4 }}>
                    <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{props.t(statusKey)}</Text>
                  </View>
                </Button>
              );
            })}
          </View>
      </View>
      <If when={busy()}>
        <View class="gap-1">
          <View class="h-[9px] overflow-hidden rounded-[4px] border border-[#d8d2c4] dark:border-[#353b32] bg-[#ede9df] dark:bg-[#2b3029]">
            <View class="h-full w-1/3 rounded-[3px] bg-[#2b5f94] dark:bg-[#4f86c6]" />
          </View>
        </View>
      </If>
      <Text class="text-[12px] text-[#6a6356] dark:text-[#a09a8c]">{status()}</Text>
    </DialogBox>
  );
}

export function SettingsDialog(props: {
  open: boolean;
  onClose: () => void;
  t: Translate;
  settings: Settings;
  info: InfoPayload;
  onSave: (settings: Settings) => void;
  ask: (options: ConfirmOptions) => Promise<string>;
  onAlert: (title: string, message: string) => void;
  onEditFixes: (fixes: Fixes, apply: (next: Fixes) => void) => void;
  onManageModels: () => void;
}) {
  const initial = props.settings;
  const engine = signal(initial.engine);
  const language = signal(initial.language);
  const theme = signal<ThemePreference>(initial.theme);
  const parallel = signal(String(initial.parallel));
  const dpi = signal(String(initial.dpi));
  const pandoc = signal(String(initial.pandoc_chunk_pages));
  const grounding = signal(initial.grounding);
  const fixFlow = signal(initial.fix_flow);
  const exportOcr = signal(initial.export_ocr_formats);
  const repairEmpty = signal(initial.repair_empty);
  const forceMissedOcr = signal(initial.force_missed_ocr);
  const notifications = signal(initial.notifications);
  const editorActive = signal(initial.flow_qwen);
  const editorThinking = signal(initial.flow_thinking);
  const editorModel = signal(initial.flow_model);
  const fixes = signal<Fixes>({ ...initial.fixes });

  const adapter = () => props.info.engines.find((item) => item.key === engine()) ?? null;
  const parallelEnabled = () => adapter()?.uses_parallel ?? true;
  const dpiEnabled = () => adapter()?.uses_dpi ?? true;
  const groundingEnabled = () => adapter()?.supports_grounding ?? false;
  const editorActiveEnabled = () => fixFlow();
  const editorModelEnabled = () => fixFlow() && editorActive();
  const editorThinkingEnabled = () => editorModelEnabled();

  const clamp = (raw: string, low: number, high: number, fallback: number): number => {
    const number = Number(raw);
    if (!Number.isFinite(number)) return fallback;
    return Math.max(low, Math.min(high, Math.trunc(number)));
  };

  const values = (): Settings => {
    const engineKey = engine();
    return {
      engine: engineKey,
      model: defaultModel(engineKey, props.info, props.settings.model),
      url: props.settings.url,
      parallel: clamp(parallel(), 1, 32, initial.parallel),
      dpi: clamp(dpi(), 72, 600, initial.dpi),
      pandoc_chunk_pages: clamp(pandoc(), 1, 1000, initial.pandoc_chunk_pages),
      grounding: grounding(),
      fix_flow: fixFlow(),
      flow_qwen: fixFlow() && editorActive(),
      flow_thinking: editorThinking(),
      flow_model: editorModel(),
      webp_images: true,
      export_ocr_formats: exportOcr(),
      repair_empty: repairEmpty(),
      force_missed_ocr: forceMissedOcr(),
      notifications: notifications(),
      language: language(),
      theme: theme(),
      fixes: { ...fixes() },
    };
  };

  const restoreDefaults = () => {
    const defaults = defaultSettings();
    parallel.set(String(defaults.parallel));
    dpi.set(String(defaults.dpi));
    pandoc.set(String(defaults.pandoc_chunk_pages));
    forceMissedOcr.set(defaults.force_missed_ocr);
    theme.set(defaults.theme);
    applyTheme(defaults.theme);
  };

  const engineItems: Option[] = props.info.engines.map((item) => ({
    value: item.key,
    title: item.settings_label || item.label,
  }));
  const editorItems: Option[] = props.info.editors.map((item) => ({
    value: item.key,
    title: item.label,
  }));
  const languageItems: Option[] = [
    { value: "system", title: props.t("settings.language_system") },
    ...props.info.languages.map((item) => ({ value: item.code, title: item.name })),
  ];
  const themeItems: Option[] = [
    { value: "system", title: props.t("settings.theme_system") },
    { value: "light", title: props.t("settings.theme_light") },
    { value: "dark", title: props.t("settings.theme_dark") },
  ];
  const cancel = () => {
    applyTheme(initial.theme);
    props.onClose();
  };

  return (
    <DialogBox
        open={props.open}
        onClose={cancel}
        title={props.t("settings.title")}
        width={640}
        height={720}
        testID="settings-dialog"
        footer={() => (
          <View class="flex-1 flex-row justify-end gap-2">
            <QtButton label={props.t("common.close")} onPress={cancel} testID="settings-close" />
            <QtButton
              label={props.t("common.save")}
              primary
              onPress={() => {
                props.onSave(values());
                props.onClose();
              }}
              testID="settings-save"
            />
          </View>
        )}
      >
        <GroupBox title={props.t("settings.group_ocr")}>
          <View class="gap-2">
            <FieldRow label={props.t("settings.engine")}>
              <QtSelect
                items={engineItems}
                value={engine()}
                onChange={engine.set}
                accessibilityLabel={props.t("settings.engine")}
                tooltip={props.t("settings.note")}
                testID="settings-engine"
              />
            </FieldRow>
            <FieldRow label={props.t("settings.parallel")}>
              <QtInput
                value={parallel()}
                onChange={parallel.set}
                disabled={!parallelEnabled()}
                testID="settings-parallel"
              />
            </FieldRow>
            <FieldRow label={props.t("settings.dpi")}>
              <QtInput value={dpi()} onChange={dpi.set} disabled={!dpiEnabled()} testID="settings-dpi" />
            </FieldRow>
            <QtCheckbox
              checked={grounding()}
              onChange={grounding.set}
              label={props.t("settings.grounding")}
              disabled={!groundingEnabled()}
              testID="settings-grounding"
            />
            <QtCheckbox
              checked={repairEmpty()}
              onChange={repairEmpty.set}
              label={props.t("settings.repair_empty")}
              testID="settings-repair-empty"
            />
            <QtCheckbox
              checked={forceMissedOcr()}
              onChange={forceMissedOcr.set}
              label={props.t("settings.force_missed_ocr")}
              tooltip={props.t("settings.force_missed_ocr_help")}
              testID="settings-force-missed-ocr"
            />
            <View
              onPress={() => {
                void openUrl("https://ramalama.ai/");
              }}
            >
              <Text class="text-[13px] text-[#2b5f94] dark:text-[#7fb2e8] underline">
                {props.t("settings.ramalama_setup")}
              </Text>
            </View>
          </View>
        </GroupBox>

        <GroupBox title={props.t("settings.group_editor")}>
          <View class="gap-2">
            <QtCheckbox
              checked={fixFlow()}
              onChange={fixFlow.set}
              label={props.t("settings.fix_flow")}
              testID="settings-fix-flow"
            />
            <QtCheckbox
              checked={editorActive()}
              onChange={editorActive.set}
              label={props.t("settings.editor_active")}
              disabled={!editorActiveEnabled()}
              tooltip={props.t("settings.editor_help")}
              testID="settings-editor-active"
            />
            <FieldRow label={props.t("settings.editor_model")}>
              <QtSelect
                items={editorItems}
                value={editorModel()}
                onChange={editorModel.set}
                disabled={!editorModelEnabled()}
                accessibilityLabel={props.t("settings.editor_model")}
                tooltip={props.t("settings.editor_help")}
                testID="settings-editor-model"
              />
            </FieldRow>
            <QtCheckbox
              checked={editorThinking()}
              onChange={editorThinking.set}
              label={props.t("settings.editor_thinking")}
              disabled={!editorThinkingEnabled()}
              tooltip={props.t("settings.editor_thinking_help")}
              testID="settings-editor-thinking"
            />
            <View class="flex-row">
              <QtButton
                label={props.t("settings.fixes")}
                tooltip={props.t("settings.fixes_help")}
                onPress={() => props.onEditFixes({ ...fixes() }, (next) => fixes.set(next))}
                testID="settings-fixes"
              />
            </View>
          </View>
        </GroupBox>

        <GroupBox title={props.t("settings.group_output")}>
          <View class="gap-2">
            <FieldRow label={props.t("settings.theme")}>
              <QtSelect
                items={themeItems}
                value={theme()}
                onChange={(value) => {
                  const next = value as ThemePreference;
                  theme.set(next);
                  applyTheme(next);
                }}
                accessibilityLabel={props.t("settings.theme")}
                testID="settings-theme"
              />
            </FieldRow>
            <FieldRow label={props.t("settings.language")}>
              <QtSelect
                items={languageItems}
                value={language()}
                onChange={language.set}
                accessibilityLabel={props.t("settings.language")}
                testID="settings-language"
              />
            </FieldRow>
            <FieldRow label={props.t("settings.pandoc_pages")}>
              <QtInput value={pandoc()} onChange={pandoc.set} testID="settings-pandoc" />
            </FieldRow>
            <QtCheckbox
              checked={exportOcr()}
              onChange={exportOcr.set}
              label={props.t("settings.export_ocr")}
              tooltip={props.t("settings.export_ocr_help")}
              testID="settings-export-ocr"
            />
            <QtCheckbox
              checked={notifications()}
              onChange={notifications.set}
              label={props.t("settings.notifications")}
              tooltip={props.t("settings.notifications_help")}
              testID="settings-notifications"
            />
          </View>
        </GroupBox>

        <View class="flex-row items-center gap-2">
          <QtButton
            label={props.t("settings.models")}
            onPress={props.onManageModels}
            testID="settings-models"
          />
          <View class="flex-1" />
          <QtButton
            label={props.t("settings.restore_defaults")}
            onPress={restoreDefaults}
            testID="settings-restore-defaults"
          />
        </View>
      </DialogBox>
  );
}

export function FirstRunDialog(props: {
  open: boolean;
  onClose: () => void;
  t: Translate;
  settings: Settings;
  info: InfoPayload;
  onSave: (settings: Settings) => void;
  ask: (options: ConfirmOptions) => Promise<string>;
  onAlert: (title: string, message: string) => void;
  onManageModels: () => void;
}) {
  const recommendation = props.info.recommendation;
  const initialEngine =
    props.info.engines.find((item) => item.key === recommendation.engine)?.key ??
    props.settings.engine;
  const initialEditor =
    props.info.editors.find((item) => item.key === recommendation.editor_model)?.key ??
    props.settings.flow_model;
  const engine = signal(initialEngine);
  const editorActive = signal(recommendation.editor_enabled);
  const editorModel = signal(initialEditor);

  const hardware = props.info.hardware;
  const cpuText = hardware.cpu
    ? props.t("setup.cpu_value", { model: hardware.cpu, cores: hardware.cores })
    : props.t("setup.unknown");
  const ramText =
    hardware.ram_gb !== null && hardware.ram_gb !== undefined
      ? `${Number(hardware.ram_gb).toFixed(1)} GB`
      : props.t("setup.unknown");
  const gpuText =
    hardware.gpus.length === 0
      ? props.t("setup.no_gpu")
      : hardware.gpus
          .map((gpu) =>
            gpu.vram_gb !== null && gpu.vram_gb !== undefined
              ? `${gpu.name} (${Number(gpu.vram_gb).toFixed(1)} GB)`
              : gpu.name,
          )
          .join(" · ");

  const engineItems: Option[] = props.info.engines.map((item) => ({
    value: item.key,
    title: item.settings_label || item.label,
  }));
  const editorItems: Option[] = props.info.editors.map((item) => ({
    value: item.key,
    title: item.label,
  }));
  const selectedEngineLabel = () => engineLabel(engine(), props.info);
  const selectedEditorLabel = () => editorLabel(editorModel(), props.info);

  const values = (): Settings => {
    const engineKey = engine();
    return {
      ...props.settings,
      engine: engineKey,
      model: defaultModel(engineKey, props.info, props.settings.model),
      flow_qwen: editorActive(),
      flow_model: editorModel(),
    };
  };

  return (
      <DialogBox
        open={props.open}
        onClose={props.onClose}
        title={props.t("setup.title")}
        width={680}
        height={660}
        testID="setup-dialog"
        footer={() => (
          <View class="flex-1 flex-row justify-end gap-2">
            <QtButton label={props.t("setup.skip")} onPress={props.onClose} testID="setup-skip" />
            <QtButton
              label={props.t("setup.finish")}
              primary
              onPress={() => {
                props.onSave(values());
                props.onClose();
              }}
              testID="setup-finish"
            />
          </View>
        )}
      >
        <Text class="text-[13px] leading-[19px] text-[#20251f] dark:text-[#e8e6df]">{props.t("setup.intro")}</Text>

        <GroupBox title={props.t("setup.hardware")}>
          <View class="gap-2">
            <FieldRow label={props.t("setup.cpu")} labelWidth={120}>
              <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{cpuText}</Text>
            </FieldRow>
            <FieldRow label={props.t("setup.ram")} labelWidth={120}>
              <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{ramText}</Text>
            </FieldRow>
            <FieldRow label={props.t("setup.gpu")} labelWidth={120}>
              <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{gpuText}</Text>
            </FieldRow>
          </View>
        </GroupBox>

        <GroupBox title={props.t("setup.ocr")}>
          <View class="gap-2">
            <QtSelect
              items={engineItems}
              value={engine()}
              onChange={engine.set}
              accessibilityLabel={props.t("settings.engine")}
              testID="setup-engine"
            />
            <View class="rounded-[7px] border border-[#c7d8e8] dark:border-[#334c61] bg-[#e6eef6] dark:bg-[#1f2d3a] p-2">
              <Text class="text-[13px] leading-[18px] text-[#24475f] dark:text-[#b9d6ee]">
                {`${props.t("setup.recommended", { model: selectedEngineLabel() })}\n${props.t(
                  recommendation.ocr_reason,
                )}`}
              </Text>
            </View>
          </View>
        </GroupBox>

        <GroupBox title={props.t("setup.editor")}>
          <View class="gap-2">
            <QtCheckbox
              checked={editorActive()}
              onChange={editorActive.set}
              label={props.t("settings.editor_active")}
              testID="setup-editor-active"
            />
            <FieldRow label={props.t("settings.editor_model")} labelWidth={120}>
              <QtSelect
                items={editorItems}
                value={editorModel()}
                onChange={editorModel.set}
                disabled={!editorActive()}
                accessibilityLabel={props.t("settings.editor_model")}
                testID="setup-editor-model"
              />
            </FieldRow>
            <View class="rounded-[7px] border border-[#c7d8e8] dark:border-[#334c61] bg-[#e6eef6] dark:bg-[#1f2d3a] p-2">
              <Text class="text-[13px] leading-[18px] text-[#24475f] dark:text-[#b9d6ee]">
                {`${props.t("setup.recommended", { model: selectedEditorLabel() })}\n${props.t(
                  recommendation.editor_reason,
                )}`}
              </Text>
            </View>
          </View>
        </GroupBox>

        <View class="flex-row items-center gap-2">
          <QtButton
            label={props.t("settings.models")}
            onPress={props.onManageModels}
          />
          <View class="flex-1" />
        </View>
        <Text class="text-[12px] text-[#6a6356] dark:text-[#a09a8c]">{props.t("setup.models_hint")}</Text>
      </DialogBox>
  );
}

export function afterFinishItems(t: Translate): Option[] {
  return AFTER_FINISH_OPTIONS.map((key) => ({
    value: key,
    title: t(`main.after_${key}`),
  }));
}
