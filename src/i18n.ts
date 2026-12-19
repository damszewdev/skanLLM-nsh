import { EN, PL } from "./locales";
import process from "process";

export type LanguageCode = "pl" | "en";

const EXTRA: Record<LanguageCode, Record<string, string>> = {
  pl: {
    "common.yes": "Tak",
    "common.no": "Nie",
    "common.ok": "OK",
    "settings.theme": "Motyw",
    "settings.theme_system": "Systemowy",
    "settings.theme_light": "Jasny",
    "settings.theme_dark": "Ciemny",
  },
  en: {
    "common.yes": "Yes",
    "common.no": "No",
    "common.ok": "OK",
    "settings.theme": "Theme",
    "settings.theme_system": "System default",
    "settings.theme_light": "Light",
    "settings.theme_dark": "Dark",
  },
};

export const AVAILABLE_LANGUAGES: { code: LanguageCode; name: string }[] = [
  { code: "pl", name: PL._name || "Polski" },
  { code: "en", name: EN._name || "English" },
];

function languageCandidates(): string[] {
  const env = process.env || {};
  const values = [env.LANGUAGE, env.LC_ALL, env.LC_MESSAGES, env.LANG].filter(Boolean);
  const result: string[] = [];
  for (const value of values) {
    for (const item of String(value).split(":")) {
      const code = item.trim().split(/[_.@-]/)[0].toLowerCase();
      if (code && code !== "c" && code !== "posix" && !result.includes(code)) result.push(code);
    }
  }
  return result;
}

export function systemLanguage(): LanguageCode {
  for (const code of languageCandidates()) {
    if (code === "pl" || code === "en") return code;
  }
  return "en";
}

export function resolveLanguage(preference: string | null | undefined): LanguageCode {
  if (preference === "pl" || preference === "en") return preference;
  return systemLanguage();
}

export function translate(
  language: LanguageCode,
  key: string,
  params?: Record<string, unknown>,
): string {
  const catalog = { ...EN, ...EXTRA.en, ...(language === "pl" ? { ...PL, ...EXTRA.pl } : {}) };
  const raw = catalog[key] ?? key;
  if (!params) return raw;
  let missing = false;
  const rendered = raw.replace(/\{(\w+)\}/g, (_match, name: string) => {
    if (params[name] === undefined || params[name] === null) {
      missing = true;
      return `{${name}}`;
    }
    return String(params[name]);
  });
  return missing ? raw : rendered;
}

export type Translate = (key: string, params?: Record<string, unknown>) => string;
