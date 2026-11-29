"use client";
import { FormatIcu } from "@tolgee/format-icu";
import { DevTools, Tolgee } from "@tolgee/react";
import { DEFAULT_LOCALE, LOCALES, MESSAGES, type Locale } from "./config";

// Translations ship as static JSON (i18n/*.json). In `next dev`, if
// NEXT_PUBLIC_TOLGEE_API_URL/KEY are set, Tolgee loads them from the Tolgee project
// instead and enables in-context editing (Alt + click a text). The key is never
// used outside development.
const dev = process.env.NODE_ENV === "development";

export function createTolgee(language: Locale) {
  return Tolgee()
    .use(DevTools())
    .use(FormatIcu())
    .init({
      language,
      availableLanguages: [...LOCALES],
      defaultLanguage: DEFAULT_LOCALE,
      fallbackLanguage: DEFAULT_LOCALE,
      staticData: MESSAGES,
      apiUrl: dev ? process.env.NEXT_PUBLIC_TOLGEE_API_URL : undefined,
      apiKey: dev ? process.env.NEXT_PUBLIC_TOLGEE_API_KEY : undefined,
    });
}
