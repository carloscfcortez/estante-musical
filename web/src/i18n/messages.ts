// Plain lookup for server code (API errors, e-mails, metadata). Supports {param}
// placeholders only; UI code uses Tolgee (ICU plurals etc.) through useTranslate().
import { DEFAULT_LOCALE, MESSAGES, type Locale } from "./config";

export type Params = Record<string, string | number>;

function lookup(locale: Locale, key: string): string | undefined {
  let node: unknown = MESSAGES[locale];
  for (const part of key.split(".")) {
    if (node && typeof node === "object" && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === "string" ? node : undefined;
}

export function translate(locale: Locale, key: string, params?: Params): string {
  const text = lookup(locale, key) ?? lookup(DEFAULT_LOCALE, key) ?? key;
  return params ? text.replace(/\{(\w+)\}/g, (m, p) => (p in params ? String(params[p]) : m)) : text;
}
