// Locales shared by the web app and the API. Translation files live in /i18n at the
// repo root (one JSON per language, same files the mobile app uses and Tolgee imports).
import en from "../../../i18n/en.json";
import ptBR from "../../../i18n/pt-BR.json";

export const LOCALES = ["pt-BR", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "pt-BR";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const MESSAGES: Record<Locale, typeof ptBR> = { "pt-BR": ptBR, en };

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);

/** Maps "pt", "pt-PT", "en-US"... to a supported locale. */
export function toLocale(v?: string | null): Locale | null {
  const l = (v ?? "").trim().toLowerCase();
  if (l.startsWith("pt")) return "pt-BR";
  if (l.startsWith("en")) return "en";
  return null;
}

/** First supported language of an Accept-Language header, else the default. */
export function fromAcceptLanguage(header?: string | null): Locale {
  for (const part of (header ?? "").split(",")) {
    const l = toLocale(part.split(";")[0]);
    if (l) return l;
  }
  return DEFAULT_LOCALE;
}

function readCookie(header: string | null, name: string) {
  const m = header?.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

/** Locale of an API request: NEXT_LOCALE cookie (web) or Accept-Language (mobile app). */
export function requestLocale(req: Request): Locale {
  const c = readCookie(req.headers.get("cookie"), LOCALE_COOKIE);
  return isLocale(c) ? c : fromAcceptLanguage(req.headers.get("accept-language"));
}
