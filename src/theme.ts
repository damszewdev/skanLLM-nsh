import { colorScheme, setColorScheme } from "nsh";
import type { ThemePreference } from "./types";

export interface Palette {
  bg: string;
  ink: string;
  groupBg: string;
  groupBorder: string;
  groupTitle: string;
  buttonBg: string;
  buttonBorder: string;
  buttonHover: string;
  buttonActive: string;
  buttonDisabledBg: string;
  buttonDisabledBorder: string;
  buttonDisabledText: string;
  primaryBg: string;
  primaryBorder: string;
  primaryHover: string;
  primaryActive: string;
  primaryDisabledBg: string;
  primaryDisabledText: string;
  inputBorder: string;
  inputBg: string;
  focus: string;
  hint: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  recommendationBg: string;
  recommendationBorder: string;
  stageBg: string;
  stageBorder: string;
  stageText: string;
  stageWorkingBg: string;
  stageWorkingBorder: string;
  stageWorkingText: string;
  stageOkBg: string;
  stageOkBorder: string;
  stageOkText: string;
  stageErrorBg: string;
  stageErrorBorder: string;
  stageErrorText: string;
  stepIdleBg: string;
  stepIdleBorder: string;
  stepActiveBg: string;
  stepActiveText: string;
  stepDoneBg: string;
  stepDoneBorder: string;
  tabBg: string;
  tabHover: string;
  progressTrack: string;
  queue: string;
  selected: string;
  alternating: string;
  link: string;
  placeholder: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
}

export const LIGHT: Palette = {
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
  primaryDisabledText: "#f5f7fa",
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
  stepActiveText: "#1f4c78",
  stepDoneBg: "#edf6ea",
  stepDoneBorder: "#bfd7b7",
  tabBg: "#ebe6da",
  tabHover: "#f3efe5",
  progressTrack: "#ede9df",
  queue: "#3e6b35",
  selected: "#dbe9f4",
  alternating: "#f7f4ec",
  link: "#2b5f94",
  placeholder: "#9a9488",
  tooltipBg: "#fffdf8",
  tooltipBorder: "#d8d2c4",
  tooltipText: "#20251f",
};

export const DARK: Palette = {
  bg: "#151814",
  ink: "#e8e6df",
  groupBg: "#1d211c",
  groupBorder: "#353b32",
  groupTitle: "#b9b4a7",
  buttonBg: "#252a23",
  buttonBorder: "#3d4439",
  buttonHover: "#2f352c",
  buttonActive: "#383f34",
  buttonDisabledBg: "#1f231e",
  buttonDisabledBorder: "#2e332c",
  buttonDisabledText: "#777d72",
  primaryBg: "#4f86c6",
  primaryBorder: "#3f73b0",
  primaryHover: "#5d93d2",
  primaryActive: "#3f73b0",
  primaryDisabledBg: "#2c3d4e",
  primaryDisabledText: "#8a9bad",
  inputBorder: "#3b4238",
  inputBg: "#181c17",
  focus: "#6ea3df",
  hint: "#a09a8c",
  chipBg: "#1f2d3a",
  chipBorder: "#334c61",
  chipText: "#b9d6ee",
  recommendationBg: "#1f2d3a",
  recommendationBorder: "#334c61",
  stageBg: "#1b1f1a",
  stageBorder: "#32382f",
  stageText: "#d7d3c8",
  stageWorkingBg: "#1c2834",
  stageWorkingBorder: "#334c61",
  stageWorkingText: "#b9d6ee",
  stageOkBg: "#1c2a1c",
  stageOkBorder: "#34503a",
  stageOkText: "#a9d6a2",
  stageErrorBg: "#2d1d1b",
  stageErrorBorder: "#5a332d",
  stageErrorText: "#e4a59a",
  stepIdleBg: "#232821",
  stepIdleBorder: "#343a31",
  stepActiveBg: "#1f2d3a",
  stepActiveText: "#b9d6ee",
  stepDoneBg: "#1c2a1c",
  stepDoneBorder: "#34503a",
  tabBg: "#232821",
  tabHover: "#2a3028",
  progressTrack: "#2b3029",
  queue: "#78b86c",
  selected: "#263c4f",
  alternating: "#1a1e19",
  link: "#7fb2e8",
  placeholder: "#777d72",
  tooltipBg: "#222720",
  tooltipBorder: "#3b4238",
  tooltipText: "#e8e6df",
};

export function isDark(): boolean {
  return colorScheme() === "dark";
}

export function currentPalette(): Palette {
  return isDark() ? DARK : LIGHT;
}

export function normalizeTheme(value: unknown): ThemePreference {
  return value === "light" || value === "dark" || value === "system" ? value : "system";
}

export function applyTheme(preference: unknown): void {
  setColorScheme(normalizeTheme(preference));
}
