import { Scroll, Text, View } from "nsh";
import type { Modifiers } from "nsh";
import { Button, Checkbox, Dialog, Input, Progress, Radio, Select, Tooltip } from "nsh/base";

export function tooltipNode(text?: string) {
  if (!text) return undefined;
  return (
    <Tooltip class="max-w-[340px] rounded-md border border-[#d8d2c4] dark:border-[#353b32] bg-[#fffdf8] dark:bg-[#1d211c] px-2 py-1 shadow-md">
      <Text class="text-[12px] text-[#20251f] dark:text-[#e8e6df]">{text}</Text>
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
    ? "rounded-[6px] border border-[#244f7c] dark:border-[#3f73b0] bg-[#2b5f94] dark:bg-[#4f86c6] px-3.5 py-1 font-bold text-white hover:bg-[#244f7c] dark:hover:bg-[#5d93d2] active:bg-[#1c3f64] dark:active:bg-[#3f73b0] disabled:border-[#c9d6e2] dark:disabled:border-[#2c3d4e] disabled:bg-[#c9d6e2] dark:disabled:bg-[#2c3d4e] disabled:text-[#f5f7fa] dark:disabled:text-[#8a9bad]"
    : "rounded-[6px] border border-[#c9c2b3] dark:border-[#3d4439] bg-[#fffdf8] dark:bg-[#1d211c] px-2.5 py-1 font-medium text-[#20251f] dark:text-[#e8e6df] hover:bg-[#f2eee5] dark:hover:bg-[#2f352c] hover:border-[#b5ad9c] dark:hover:border-[#4a5245] active:bg-[#e8e2d4] dark:active:bg-[#383f34] disabled:border-[#dfd9cb] dark:disabled:border-[#2e332c] disabled:bg-[#f0ede5] dark:disabled:bg-[#1f231e] disabled:text-[#9a9488] dark:disabled:text-[#777d72]";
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
      {props.children ?? <Text class={`text-[13px] ${props.primary ? "font-bold text-white" : "text-[#20251f] dark:text-[#e8e6df]"}`}>{props.label ?? ""}</Text>}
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
    "rounded-[5px] border border-[#cfc8b8] dark:border-[#3b4238] bg-white dark:bg-[#1a1e19] px-1.5 py-0.5 text-[13px] text-[#20251f] dark:text-[#e8e6df] placeholder:text-[#9a9488] dark:placeholder:text-[#777d72] focus:border-[#2b5f94] dark:focus:border-[#6ea3df]";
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
      <View class="w-full flex-row items-center justify-between rounded-[5px] border border-[#dfd9cb] dark:border-[#2e332c] bg-[#f0ede5] dark:bg-[#1f231e] px-1.5 py-1 opacity-70">
        <Text class="text-[13px] text-[#9a9488] dark:text-[#777d72]">{selected()?.title ?? props.value}</Text>
        <Text class="text-[12px] text-[#9a9488] dark:text-[#777d72]">▾</Text>
      </View>
    ) : (
      <View class="w-full flex-row items-center justify-between rounded-[5px] border border-[#cfc8b8] dark:border-[#3b4238] bg-white dark:bg-[#1a1e19] px-1.5 py-1">
        <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{selected()?.title ?? props.value}</Text>
        <Text class="text-[12px] text-[#4f493d] dark:text-[#b9b4a7]">▾</Text>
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
      popupClass="rounded-[6px] border border-[#d8d2c4] dark:border-[#353b32] bg-[#fffdf8] dark:bg-[#1d211c] p-1 shadow-md"
      listClass="max-h-[320px]"
      itemClass="rounded-[4px] px-2 py-1 text-[13px] text-[#20251f] dark:text-[#e8e6df] focus:bg-[#e6eef6] dark:focus:bg-[#1f2d3a] selected:bg-[#dbe9f4] dark:selected:bg-[#263c4f]"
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
      indicatorClass="h-4 w-4 items-center justify-center rounded-[3px] border border-[#c9c2b3] dark:border-[#3d4439] bg-white dark:bg-[#1a1e19] checked:border-[#2b5f94] dark:checked:border-[#4f86c6] checked:bg-[#2b5f94] dark:checked:bg-[#4f86c6]"
      indicator={
        props.checked ? <Text class="text-[11px] font-bold text-white">✓</Text> : undefined
      }
    >
      <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{props.label}</Text>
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
      <View class="h-3.5 w-3.5 items-center justify-center rounded-full border border-[#c9c2b3] dark:border-[#3d4439] bg-white dark:bg-[#1a1e19] group-checked:border-[#2b5f94] dark:group-checked:border-[#4f86c6]">
        <View class="h-1.5 w-1.5 rounded-full bg-[#2b5f94] dark:bg-[#4f86c6] opacity-0 group-checked:opacity-100" />
      </View>
      <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{props.label}</Text>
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
      trackClass="h-[9px] overflow-hidden rounded-[4px] border border-[#d8d2c4] dark:border-[#353b32] bg-[#ede9df] dark:bg-[#2b3029]"
      indicatorClass={`h-full rounded-[3px] ${props.queue ? "bg-[#3e6b35] dark:bg-[#78b86c]" : "bg-[#2b5f94] dark:bg-[#4f86c6]"}`}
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
      ? "border-2 border-[#2b5f94] dark:border-[#4f86c6] bg-[#eef4fa] dark:bg-[#1c2834]"
      : "border border-[#d8d2c4] dark:border-[#353b32] bg-[#fffdf8] dark:bg-[#1d211c]";
  return (
    <View
      class={`rounded-[8px] p-2 pt-1.5 ${borderClass()} ${props.class ?? ""}`}
      style={props.style}
      testID={props.testID}
      onFileDragEnter={props.onFileDragEnter}
      onFileDragLeave={props.onFileDragLeave}
      onFileDrop={props.onFileDrop}
    >
      <Text class="mb-1 text-[13px] font-semibold text-[#4f493d] dark:text-[#b9b4a7]">{props.title}</Text>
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
        <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]" tooltip={tooltipNode(props.labelTooltip)}>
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
      class={`relative flex-1 overflow-hidden rounded-[5px] border border-[#cfc8b8] dark:border-[#3b4238] bg-white dark:bg-[#1a1e19] ${props.class ?? ""}`}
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
                        ? "bg-[#dbe9f4] dark:bg-[#263c4f]"
                        : index() % 2 === 1
                          ? "bg-[#f7f4ec] dark:bg-[#1a1e19]"
                          : "bg-white dark:bg-[#1a1e19]"
                    }`}
                  >
                    <Text class="text-[13px] text-[#20251f] dark:text-[#e8e6df]">{row.label}</Text>
                  </View>
                );
              }}
            </Each>
          </View>
        }
      >
        <View class="flex-1 items-center justify-center p-3">
          <Text class="text-center text-[13px] text-[#6a6356] dark:text-[#a09a8c]">{props.hint}</Text>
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
      backdropClass="bg-black/40 dark:bg-black/60"
      accessibilityLabel={props.title}
      testID={props.testID}
      class="m-auto gap-2 rounded-[8px] border border-[#d8d2c4] dark:border-[#353b32] bg-[#f4f1ea] dark:bg-[#151814] p-3 shadow-2xl"
      style={{
        width: props.width ?? 600,
        height: props.height ?? 600,
        maxWidth: "92%",
        maxHeight: "90%",
      }}
    >
      <Text class="text-[16px] font-semibold text-[#20251f] dark:text-[#e8e6df]">{props.title}</Text>
      <Scroll style={{ flex: 1 }} class="rounded-[6px] border border-[#e3ded1] dark:border-[#32382f] bg-[#fbf9f4] dark:bg-[#1b1f1a] p-2">
        <View class="gap-2">{props.children}</View>
      </Scroll>
      <View class="flex-row items-center gap-2">{props.footer ? props.footer() : null}</View>
    </Dialog>
  );
}
