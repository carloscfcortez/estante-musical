// Locales shared by the web app and the API. Translation files live in /i18n at the
// repo root, split by namespace: i18n/<namespace>/<locale>.json (the same files the
// mobile app uses and Tolgee imports). Keys keep their full path ("dashboard.title"),
// so code calls t("dashboard.title") without naming the namespace.
import type { TolgeeStaticData } from "@tolgee/react";
import appEn from "../../../i18n/app/en.json";
import appPtBR from "../../../i18n/app/pt-BR.json";
import authEn from "../../../i18n/auth/en.json";
import authPtBR from "../../../i18n/auth/pt-BR.json";
import commonEn from "../../../i18n/common/en.json";
import commonPtBR from "../../../i18n/common/pt-BR.json";
import errorsEn from "../../../i18n/errors/en.json";
import errorsPtBR from "../../../i18n/errors/pt-BR.json";
import legalEn from "../../../i18n/legal/en.json";
import legalPtBR from "../../../i18n/legal/pt-BR.json";
import siteEn from "../../../i18n/site/en.json";
import sitePtBR from "../../../i18n/site/pt-BR.json";

export const LOCALES = ["pt-BR", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "pt-BR";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Tolgee namespaces (one folder each in /i18n). The first one is the default. */
export const NAMESPACES = ["common", "auth", "app", "errors", "site", "legal"] as const;
export type Namespace = (typeof NAMESPACES)[number];

const ptBR = { common: commonPtBR, auth: authPtBR, app: appPtBR, errors: errorsPtBR, site: sitePtBR, legal: legalPtBR };
export const NS_MESSAGES: Record<Locale, Record<Namespace, object>> = {
  "pt-BR": ptBR,
  en: { common: commonEn, auth: authEn, app: appEn, errors: errorsEn, site: siteEn, legal: legalEn },
};

type Messages = typeof commonPtBR & typeof authPtBR & typeof appPtBR & typeof errorsPtBR & typeof sitePtBR & typeof legalPtBR;
const merge = (l: Locale) => Object.assign({}, ...NAMESPACES.map((ns) => NS_MESSAGES[l][ns])) as Messages;

/** All namespaces merged per locale (server-side lookups, label helpers, types). */
export const MESSAGES: Record<Locale, Messages> = { "pt-BR": merge("pt-BR"), en: merge("en") };

/** Tolgee static data: { "pt-BR:common": {...}, "en:app": {...}, ... }. */
export const TOLGEE_STATIC_DATA = Object.fromEntries(
  LOCALES.flatMap((l) => NAMESPACES.map((ns) => [`${l}:${ns}`, NS_MESSAGES[l][ns]])),
) as TolgeeStaticData;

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
