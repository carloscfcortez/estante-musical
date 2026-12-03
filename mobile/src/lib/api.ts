import ky, { HTTPError, TimeoutError } from "ky";
import type { TFn } from "@/i18n/labels";
import { currentLocale } from "@/i18n";
import { API_URL } from "./config";
import { freshIdToken } from "./firebase";
import { firebaseErrorCode } from "./firebase-errors";

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;
export const setToken = (t: string | null) => { token = t; };
export const setOnUnauthorized = (fn: () => void) => { onUnauthorized = fn; };
export const getToken = () => token;

const TIMEOUT_MS = 20_000;

// Logs das requisições (aparecem no terminal do `npx expo start`). Nunca mostram token nem corpo.
const started = new WeakMap<Request, number>();
const path = (url: string) => url.replace(API_URL, "");
console.log(`[api] servidor: ${API_URL}`);

// Mesma API do web (Next.js), autenticada com o ID token do Firebase (Bearer).
export const api = ky.create({
  prefix: `${API_URL}/api/`,
  timeout: TIMEOUT_MS,
  retry: 0,
  hooks: {
    beforeRequest: [async ({ request }) => {
      const t = (await freshIdToken().catch(() => null)) ?? token;
      if (t) request.headers.set("Authorization", `Bearer ${t}`);
      request.headers.set("Accept-Language", currentLocale()); // e.g. language of the password reset e-mail
      started.set(request, Date.now());
      console.log(`[api] → ${request.method} ${path(request.url)}`);
    }],
    afterResponse: [({ request, response }) => {
      const ms = Date.now() - (started.get(request) ?? Date.now());
      console.log(`[api] ← ${response.status} ${request.method} ${path(request.url)} (${ms} ms)`);
      if (response.status === 401) onUnauthorized?.();
    }],
    beforeError: [({ error }) => {
      if (!(error instanceof HTTPError)) console.warn(`[api] ✕ ${error.name}: ${error.message}`);
      return error;
    }],
  },
});

// API errors carry a stable `code` (key under "errors." in i18n/*/*.json); `error` is the fallback text.
export async function errorMessage(e: unknown, t: TFn) {
  if (e instanceof HTTPError) {
    const body = (await e.response.json().catch(() => null)) as { error?: string; code?: string; params?: Record<string, string | number> } | null;
    if (body?.code) return t(`errors.${body.code}`, body.error ?? body.code, body.params ?? {});
    return body?.error ?? t("common.httpError", { status: e.response.status });
  }
  // Firebase Authentication errors. "" = cancelled by the person.
  if (e instanceof Error && "code" in e && typeof e.code === "string" && e.code.startsWith("auth/")) {
    console.warn("[auth]", e.code);
    const key = firebaseErrorCode(e.code);
    return key ? t(`errors.${key}`) : "";
  }
  if (e instanceof Error && "code" in e && e.code === "ERR_REQUEST_CANCELED") return ""; // Apple sign-in cancelled
  if (e instanceof TimeoutError) return t("errors.serverTimeout", { seconds: TIMEOUT_MS / 1000, url: API_URL });
  if (e instanceof TypeError && /network/i.test(e.message)) return t("errors.networkError", { url: API_URL });
  return e instanceof Error ? e.message : t("common.unexpectedError");
}
