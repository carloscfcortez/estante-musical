import "./polyfills"; // must run before Tolgee formats anything
import { FormatIcu } from "@tolgee/format-icu";
import { Tolgee, TolgeeProvider, useTolgee } from "@tolgee/react";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import en from "../../../i18n/en.json";
import ptBR from "../../../i18n/pt-BR.json";

// Same translation files as the web app (i18n/*.json at the repo root, imported into Tolgee).
export const LOCALES = ["pt-BR", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "pt-BR";

const toLocale = (v?: string | null): Locale | null => {
  const l = (v ?? "").toLowerCase();
  return l.startsWith("pt") ? "pt-BR" : l.startsWith("en") ? "en" : null;
};
// Device language, without extra native modules.
const deviceLocale = (): Locale => {
  try { return toLocale(Intl.DateTimeFormat().resolvedOptions().locale) ?? DEFAULT_LOCALE; } catch { return DEFAULT_LOCALE; }
};

const KEY = "locale";
const store = {
  get: () => (Platform.OS === "web" ? Promise.resolve(localStorage.getItem(KEY)) : SecureStore.getItemAsync(KEY)),
  set: (v: string) => (Platform.OS === "web" ? Promise.resolve(localStorage.setItem(KEY, v)) : SecureStore.setItemAsync(KEY, v)),
};

export const tolgee = Tolgee()
  .use(FormatIcu())
  .init({
    language: deviceLocale(),
    availableLanguages: [...LOCALES],
    defaultLanguage: DEFAULT_LOCALE,
    fallbackLanguage: DEFAULT_LOCALE,
    staticData: { "pt-BR": ptBR, en },
  });

/** Current language, also sent to the API (Accept-Language) and to the score viewer. */
export const currentLocale = (): Locale => toLocale(tolgee.getLanguage()) ?? DEFAULT_LOCALE;

export async function setLocale(l: Locale) {
  await tolgee.changeLanguage(l);
  await store.set(l);
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    store.get()
      .then((saved) => { const l = toLocale(saved); return l ? tolgee.changeLanguage(l) : undefined; })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);
  if (!ready) return null;
  return <TolgeeProvider tolgee={tolgee} options={{ useSuspense: false }}>{children}</TolgeeProvider>;
}

export const useLocale = () => (toLocale(useTolgee(["language"]).getLanguage()) ?? DEFAULT_LOCALE);
