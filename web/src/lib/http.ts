"use client";
import ky, { HTTPError } from "ky";
import type { TFn } from "@/i18n/labels";
import { firebaseErrorCode } from "./firebase-errors";

// Cliente da API. No web usa o cookie da sessão; no visualizador embutido do app
// mobile o token chega em window.__API_TOKEN.
export const http = ky.create({
  prefixUrl: "/api",
  timeout: 60_000,
  hooks: {
    beforeRequest: [
      (req) => {
        const t = typeof window !== "undefined" ? (window as unknown as { __API_TOKEN?: string }).__API_TOKEN : undefined;
        if (t) req.headers.set("Authorization", `Bearer ${t}`);
      },
    ],
  },
});

// API errors carry a stable `code` (key under "errors." in i18n/*/*.json); `error` is the
// Portuguese text, used as fallback.
export async function errorMessage(e: unknown, t: TFn) {
  if (e instanceof HTTPError) {
    const body = (await e.response.json().catch(() => null)) as { error?: string; code?: string; params?: Record<string, string | number> } | null;
    if (body?.code) return t(`errors.${body.code}`, body.error ?? body.code, body.params ?? {});
    return body?.error ?? t("common.httpError", { status: e.response.status });
  }
  // Firebase Authentication errors (lib/firebase-client.ts). "" = cancelled by the person.
  if (e instanceof Error && "code" in e && typeof e.code === "string" && e.code.startsWith("auth/")) {
    console.warn("[auth]", e.code);
    const key = firebaseErrorCode(e.code);
    return key ? t(`errors.${key}`) : "";
  }
  return e instanceof Error ? e.message : t("common.unexpectedError");
}
