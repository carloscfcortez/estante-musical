"use client";
import ky, { HTTPError } from "ky";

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

export async function errorMessage(e: unknown) {
  if (e instanceof HTTPError) {
    const body = (await e.response.json().catch(() => null)) as { error?: string } | null;
    return body?.error ?? `Erro ${e.response.status}`;
  }
  return e instanceof Error ? e.message : "Erro inesperado";
}
