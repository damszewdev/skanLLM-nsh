import { Scroll, Text, View } from "nsh";
import type { Modifiers } from "nsh";
import { Button, Checkbox, Dialog, Input, Progress, Radio, Select, Tooltip } from "nsh/base";

export const C = {
  bg: "#f4f1ea",
  ink: "#20251f",
  groupBg: "#fffdf8",
  groupBorder: "#d8d2c4",
  groupTitle: "#4f493d",
  buttonBg: "#fffdf8",
  buttonBorder: "#c9c2b3",
  buttonHover: "#f2eee5",
  buttonActive: "#e8e2d4",
  buttonDisabledBg: "#f0ede5",
  buttonDisabledBorder: "#dfd9cb",
  buttonDisabledText: "#9a9488",
  primaryBg: "#2b5f94",
  primaryBorder: "#244f7c",
  primaryHover: "#244f7c",
  primaryActive: "#1c3f64",
  primaryDisabledBg: "#c9d6e2",
  inputBorder: "#cfc8b8",
  inputBg: "#ffffff",
  focus: "#2b5f94",
  hint: "#6a6356",
  chipBg: "#e6eef6",
  chipBorder: "#c7d8e8",
  chipText: "#24475f",
  recommendationBg: "#e6eef6",
  recommendationBorder: "#c7d8e8",
  stageBg: "#fbf9f4",
  stageBorder: "#e3ded1",
  stageText: "#3f3a31",
  stageWorkingBg: "#eef4fa",
  stageWorkingBorder: "#c7d8e8",
  stageWorkingText: "#24475f",
  stageOkBg: "#edf6ea",
  stageOkBorder: "#bfd7b7",
  stageOkText: "#2e5b25",
  stageErrorBg: "#fbeeea",
  stageErrorBorder: "#e6c2b8",
  stageErrorText: "#9b342b",
  stepIdleBg: "#eee9dd",
  stepIdleBorder: "#ddd6c7",
  stepActiveBg: "#e6eef6",
  stepDoneBg: "#edf6ea",
  stepDoneBorder: "#bfd7b7",
  tabBg: "#ebe6da",
  progressTrack: "#ede9df",
  queue: "#3e6b35",
  selected: "#dbe9f4",
  alternating: "#f7f4ec",
};

export function tooltipNode(text?: string) {
  if (!text) return undefined;
  return (
    <Tooltip class="max-w-[340px] rounded-md border border-[#d8d2c4] bg-[#fffdf8] px-2 py-1 shadow-md">
      <Text class="text-[12px] text-[#20251f]">{text}</Text>
    </Tooltip>
  );
}

export function QtButton(props: {
  label?: string;
  children?: any;
  onPress?: () => void;
  disabled?: boolean;
  primary?: boolean;
  class?: string;
  style?: any;
  testID?: string;
  tooltip?: string;
  accessibilityLabel?: string;
}) {
  const base = props.primary
    ? "rounded-[6px] border border-[#244f7c] bg-[#2b5f94] px-3.5 py-1 font-bold text-white hover:bg-[#244f7c] active:bg-[#1c3f64] disabled:border-[#c9d6e2] disabled:bg-[#c9d6e2] disabled:text-[#f5f7fa]"
    : "rounded-[6px] border border-[#c9c2b3] bg-[#fffdf8] px-2.5 py-1 font-medium text-[#20251f] hover:bg-[#f2eee5] hover:border-[#b5ad9c] active:bg-[#e8e2d4] disabled:border-[#dfd9cb] disabled:bg-[#f0ede5] disabled:text-[#9a9488]";
  return (
    <Button
      onPress={props.onPress}
      disabled={props.disabled}
      class={`${base} ${props.class ?? ""}`}
      style={props.style}
      testID={props.testID}
      tooltip={tooltipNode(props.tooltip)}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
    >
      {props.children ?? <Text class={`text-[13px] ${props.primary ? "font-bold text-white" : "text-[#20251f]"}`}>{props.label ?? ""}</Text>}
    </Button>
  );
}

export function QtInput(props: {
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  readonly?: boolean;
  disabled?: boolean;
  multiline?: boolean;
  testID?: string;
  class?: string;
  style?: any;
  autoFocus?: boolean;
  accessibilityLabel?: string;
  tooltip?: string;
  onSubmit?: () => void;
}) {
  const base =
    "rounded-[5px] border border-[#cfc8b8] bg-white px-1.5 py-0.5 text-[13px] text-[#20251f] placeholder:text-[#9a9488] focus:border-[#2b5f94]";
  return (
    <Input
      value={props.value}
      onChange={(event) => props.onChange && props.onChange(event.value)}
      onSubmit={props.onSubmit ? () => props.onSubmit && props.onSubmit() : undefined}
      placeholder={props.placeholder}
      multiline={props.multiline}
      readonly={props.readonly || props.disabled}
      focusable={!props.disabled}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      tooltip={tooltipNode(props.tooltip)}
      class={`${base} ${props.disabled ? "opacity-60" : ""} ${props.class ?? ""}`}
      style={props.style}
    />
  );
}

export interface Option {
  value: string;
  title: string;
}

export function QtSelect(props: {
  items: Option[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  testID?: string;
  class?: string;
  style?: any;
  accessibilityLabel?: string;
  tooltip?: string;
}) {
  const selected = () => props.items.find((item) => item.value === props.value);
  const trigger =
    props.disabled ? (
      <View class="w-full flex-row items-center justify-between rounded-[5px] border border-[#dfd9cb] bg-[#f0ede5] px-1.5 py-1 opacity-70">
        <Text class="text-[13px] text-[#9a9488]">{selected()?.title ?? props.value}</Text>
        <Text class="text-[12px] text-[#9a9488]">▾</Text>
      </View>
    ) : (
      <View class="w-full flex-row items-center justify-between rounded-[5px] border border-[#cfc8b8] bg-white px-1.5 py-1">
        <Text class="text-[13px] text-[#20251f]">{selected()?.title ?? props.value}</Text>
        <Text class="text-[12px] text-[#4f493d]">▾</Text>
      </View>
    );
  return (
    <Select
      items={props.items}
      value={props.value}
      onChange={(event) => event.value !== null && props.onChange(event.value)}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      tooltip={tooltipNode(props.tooltip)}
      testID={props.testID}
      trigger={trigger}
      class={`w-full ${props.class ?? ""}`}
      style={props.style}
      popupClass="rounded-[6px] border border-[#d8d2c4] bg-[#fffdf8] p-1 shadow-md"
      listClass="max-h-[320px]"
      itemClass="rounded-[4px] px-2 py-1 text-[13px] text-[#20251f] focus:bg-[#e6eef6] selected:bg-[#dbe9f4]"
    />
  );
}

export function QtCheckbox(props: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  testID?: string;
  class?: string;
  tooltip?: string;
}) {
  return (
    <Checkbox
      checked={props.checked}
      onChange={(event) => props.onChange(event.checked)}
      disabled={props.disabled}
      testID={props.testID}
      tooltip={tooltipNode(props.tooltip)}
      class={`flex-row items-center gap-1.5 ${props.disabled ? "opacity-60" : ""} ${props.class ?? ""}`}
      indicatorClass="h-4 w-4 items-center justify-center rounded-[3px] border border-[#c9c2b3] bg-white checked:border-[#2b5f94] checked:bg-[#2b5f94]"
      indicator={
        props.checked ? <Text class="text-[11px] font-bold text-white">✓</Text> : undefined
      }
    >
      <Text class="text-[13px] text-[#20251f]">{props.label}</Text>
    </Checkbox>
  );
}

export function QtRadio(props: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  testID?: string;
  class?: string;
}) {
  return (
    <Radio
      checked={props.checked}
      onChange={(event) => props.onChange(event.checked)}
      disabled={props.disabled}
      testID={props.testID}
      class={`group flex-row items-center gap-1.5 ${props.disabled ? "opacity-60" : ""} ${props.class ?? ""}`}
    >
      <View class="h-3.5 w-3.5 items-center justify-center rounded-full border border-[#c9c2b3] bg-white group-checked:border-[#2b5f94]">
        <View class="h-1.5 w-1.5 rounded-full bg-[#2b5f94] opacity-0 group-checked:opacity-100" />
      </View>
      <Text class="text-[13px] text-[#20251f]">{props.label}</Text>
    </Radio>
  );
}

export function QtProgress(props: {
  value: number;
  indeterminate?: boolean;
  queue?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  class?: string;
}) {
  return (
    <Progress
      value={Math.max(0, Math.min(100, props.value))}
      indeterminate={props.indeterminate}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      class={props.class}
      trackClass="h-[9px] overflow-hidden rounded-[4px] border border-[#d8d2c4] bg-[#ede9df]"
      indicatorClass={`h-full rounded-[3px] ${props.queue ? "bg-[#3e6b35]" : "bg-[#2b5f94]"}`}
    />
  );
}

export function GroupBox(props: {
  title: string;
  children?: any;
  class?: string;
  style?: any;
  dropActive?: boolean;
  testID?: string;
  onFileDragEnter?: (event: { uris: string[]; mimeTypes: string[] }) => void;
  onFileDragLeave?: () => void;
  onFileDrop?: (event: {
    uris: string[];
    mimeTypes: string[];
    pagePosition?: { x: number; y: number };
    files: {
      file: File | null;
      name: string;
      type: string;
      size: number;
      status: "read" | "tooLarge";
    }[];
  }) => void;
}) {
  const borderClass = () =>
    props.dropActive
      ? "border-2 border-[#2b5f94] bg-[#eef4fa]"
      : "border border-[#d8d2c4] bg-[#fffdf8]";
  return (
    <View
      class={`rounded-[8px] p-2 pt-1.5 ${borderClass()} ${props.class ?? ""}`}
      style={props.style}
      testID={props.testID}
      onFileDragEnter={props.onFileDragEnter}
      onFileDragLeave={props.onFileDragLeave}
      onFileDrop={props.onFileDrop}
    >
      <Text class="mb-1 text-[13px] font-semibold text-[#4f493d]">{props.title}</Text>
      {props.children}
    </View>
  );
}

export function FieldRow(props: {
  label: string;
  children?: any;
  labelWidth?: number;
  labelTooltip?: string;
}) {
  return (
    <View class="flex-row items-start gap-3">
      <View style={{ width: props.labelWidth ?? 132, paddingTop: 5 }}>
        <Text class="text-[13px] text-[#20251f]" tooltip={tooltipNode(props.labelTooltip)}>
          {props.label}
        </Text>
      </View>
      <View class="flex-1">{props.children}</View>
    </View>
  );
}

export interface ListItem {
  id: string;
  label: string;
}

export function HintList(props: {
  items: ListItem[];
  selected: string[];
  onSelect: (id: string, modifiers: Modifiers) => void;
  hint: string;
  testID?: string;
  class?: string;
  style?: any;
}) {
  return (
    <View
      class={`relative flex-1 overflow-hidden rounded-[5px] border border-[#cfc8b8] bg-white ${props.class ?? ""}`}
      style={props.style}
      testID={props.testID}
    >
      <If
        when={props.items.length === 0}
        else={
          <View class="py-1">
            <Each of={props.items} key={(item) => item.id}>
              {(item, index) => {
                const row = item();
                const selected = props.selected.includes(row.id);
                return (
                  <View
                    onPress={(event) => props.onSelect(row.id, event.modifiers)}
                    class={`px-2 py-1 ${
                      selected
                        ? "bg-[#dbe9f4]"
                        : index() % 2 === 1
                          ? "bg-[#f7f4ec]"
                          : "bg-white"
                    }`}
                  >
                    <Text class="text-[13px] text-[#20251f]">{row.label}</Text>
                  </View>
                );
              }}
            </Each>
          </View>
        }
      >
        <View class="flex-1 items-center justify-center p-3">
          <Text class="text-center text-[13px] text-[#6a6356]">{props.hint}</Text>
        </View>
      </If>
    </View>
  );
}

export function DialogBox(props: {
  open: boolean;
  onClose: () => void;
  title: string;
  width?: number;
  height?: number;
  children?: any;
  footer?: () => any;
  closeOnEscape?: boolean;
  closeOnBackdropPress?: boolean;
  testID?: string;
}) {
  return (
    <Dialog
      open={props.open}
      animation="fade"
      onOpenChange={(event) => {
        if (!event.open) props.onClose();
      }}
      closeOnEscape={props.closeOnEscape ?? true}
      closeOnBackdropPress={props.closeOnBackdropPress ?? true}
      backdropClass="bg-black/40"
      accessibilityLabel={props.title}
      testID={props.testID}
      class="m-auto gap-2 rounded-[8px] border border-[#d8d2c4] bg-[#f4f1ea] p-3 shadow-2xl"
      style={{
        width: props.width ?? 600,
        height: props.height ?? 600,
        maxWidth: "92%",
        maxHeight: "90%",
      }}
    >
      <Text class="text-[16px] font-semibold text-[#20251f]">{props.title}</Text>
      <Scroll style={{ flex: 1 }} class="rounded-[6px] border border-[#e3ded1] bg-[#fbf9f4] p-2">
        <View class="gap-2">{props.children}</View>
      </Scroll>
      <View class="flex-row items-center gap-2">{props.footer ? props.footer() : null}</View>
    </Dialog>
  );
}
