import type { App, Setting } from "obsidian";
import * as pipeUiModule from "./ui/pipeline-guide-ui";

export interface AvionicsSelectOption {
  value: string;
  label: string;
  desc?: string;
  swatchHex?: string;
  badge?: string;
  group?: string;
  disabled?: boolean;
}

export interface AvionicsSelectOptions {
  app?: App;
  id?: string;
  cls?: string;
  compact?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  allowUnlistedValue?: boolean;
  mount?: boolean;
  kicker?: string;
  heading?: string;
  ariaLabel?: string;
  tip?: string;
  tipPos?: "top" | "bottom" | "left" | "right";
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  value?: string;
  options: AvionicsSelectOption[];
  onChange?: (value: string, option?: AvionicsSelectOption) => void;
}

export interface AvionicsSelectElement extends HTMLButtonElement {
  value: string;
  selectEl: HTMLButtonElement;
  setAvionicsOptions: (
    nextOptions: AvionicsSelectOption[],
    nextVal?: string
  ) => AvionicsSelectElement;
  addOption: (
    val: string,
    label: string,
    extra?: Partial<AvionicsSelectOption>
  ) => AvionicsSelectElement;
  addOptions: (
    recordOrList: Record<string, string> | AvionicsSelectOption[]
  ) => AvionicsSelectElement;
  setValue: (val: string) => AvionicsSelectElement;
  getValue: () => string;
  onChange: (fn: (val: string) => unknown) => AvionicsSelectElement;
  setDisabled: (disabled: boolean) => AvionicsSelectElement;
}

export interface AvionicsRockerOptions {
  id?: string;
  cls?: string;
  compact?: boolean;
  disabled?: boolean;
  mount?: boolean;
  stopPropagation?: boolean;
  hideStateStamp?: boolean;
  label: string;
  value?: boolean;
  checked?: boolean;
  onLabel?: string;
  offLabel?: string;
  tip?: string;
  title?: string;
  tipPos?: "top" | "bottom" | "left" | "right";
  onChange?: (checked: boolean, ev: MouseEvent) => void;
}

export interface AvionicsRockerElement extends HTMLButtonElement {
  checked: boolean;
  setRockerState: (next: boolean) => AvionicsRockerElement;
}

interface PipelineGuideAvionicsExports {
  createAvionicsSelect: (
    parentEl: HTMLElement,
    opts: AvionicsSelectOptions
  ) => AvionicsSelectElement;
  closeActiveAvionicsPopovers: () => void;
  replaceSettingDropdownWithAvionicsSelect: (
    setting: Setting,
    builderOrOpts:
      | ((dd: AvionicsSelectElement) => void)
      | AvionicsSelectOptions,
    extraOpts?: Partial<AvionicsSelectOptions>
  ) => Setting;
  createAvionicsRockerSwitch: (
    parentEl: HTMLElement,
    opts: AvionicsRockerOptions
  ) => AvionicsRockerElement;
}

const avio = pipeUiModule as unknown as PipelineGuideAvionicsExports;

export function createAvionicsSelect(
  parentEl: HTMLElement,
  opts: AvionicsSelectOptions
): AvionicsSelectElement {
  return avio.createAvionicsSelect(parentEl, opts);
}

export function closeActiveAvionicsPopovers(): void {
  avio.closeActiveAvionicsPopovers();
}

export function replaceSettingDropdownWithAvionicsSelect(
  setting: Setting,
  builderOrOpts:
    | ((dd: AvionicsSelectElement) => void)
    | AvionicsSelectOptions,
  extraOpts?: Partial<AvionicsSelectOptions>
): Setting {
  return avio.replaceSettingDropdownWithAvionicsSelect(
    setting,
    builderOrOpts,
    extraOpts
  );
}

export function createAvionicsRockerSwitch(
  parentEl: HTMLElement,
  opts: AvionicsRockerOptions
): AvionicsRockerElement {
  return avio.createAvionicsRockerSwitch(parentEl, opts);
}
