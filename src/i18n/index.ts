import en from "./messages/en.json";
import hi from "./messages/hi.json";
import mr from "./messages/mr.json";
import type { Language } from "@/domain/models/constants";

export type Messages = Record<string, string>;

const catalogs: Record<Language, Messages> = { en, hi, mr };

export const LANGUAGE_LABELS: Record<Language, string> = { en: "English", hi: "हिन्दी", mr: "मराठी" };
export const LANG_COOKIE = "bf_lang";

export function normalizeLanguage(v: string | undefined | null): Language {
  return v === "hi" || v === "mr" ? v : "en";
}

/** English is always the fallback for missing translations. */
export function getMessages(lang: Language): Messages {
  return lang === "en" ? en : { ...en, ...catalogs[lang] };
}

export function translate(messages: Messages, key: string, vars?: Record<string, string | number>): string {
  let s = messages[key] ?? (en as Messages)[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
