import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import pt from "./locales/pt-PT.json";
import en from "./locales/en.json";

export const LANGS = ["pt-PT", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "pt-PT";
const STORAGE_KEY = "yrg-lang";

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: { "pt-PT": { translation: pt }, en: { translation: en } },
    lng: DEFAULT_LANG,
    fallbackLng: DEFAULT_LANG,
    interpolation: { escapeValue: false },
    initAsync: false,
    react: { useSuspense: false },
  });
}

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

export function getStoredLang(): Lang | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(STORAGE_KEY);
  return isLang(v) ? v : null;
}

export function applyLanguage(lang: Lang) {
  if (i18n.language !== lang) void i18n.changeLanguage(lang);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }
}

export default i18n;
