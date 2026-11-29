"use client";
import ky, { HTTPError } from "ky";
import type { TFn } from "@/i18n/labels";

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

// API errors carry a stable `code` (key under "errors." in i18n/*.json); `error` is the
// Portuguese text, used as fallback.
export async function errorMessage(e: unknown, t: TFn) {
  if (e instanceof HTTPError) {
    const body = (await e.response.json().catch(() => null)) as { error?: string; code?: string; params?: Record<string, string | number> } | null;
    if (body?.code) return t(`errors.${body.code}`, body.error ?? body.code, body.params ?? {});
    return body?.error ?? t("common.httpError", { status: e.response.status });
  }
  return e instanceof Error ? e.message : t("common.unexpectedError");
}
