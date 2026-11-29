import ky, { HTTPError } from "ky";
import { API_URL } from "./config";

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;
export const setToken = (t: string | null) => { token = t; };
export const setOnUnauthorized = (fn: () => void) => { onUnauthorized = fn; };
export const getToken = () => token;

// Mesma API do web (Next.js), autenticada com token Bearer.
export const api = ky.create({
  prefix: `${API_URL}/api/`,
  timeout: 60_000,
  hooks: {
    beforeRequest: [({ request }) => { if (token) request.headers.set("Authorization", `Bearer ${token}`); }],
    afterResponse: [({ response }) => { if (response.status === 401) onUnauthorized?.(); }],
  },
});

export async function errorMessage(e: unknown) {
  if (e instanceof HTTPError) {
    const body = (await e.response.json().catch(() => null)) as { error?: string } | null;
    return body?.error ?? `Erro ${e.response.status}`;
  }
  return e instanceof Error ? e.message : "Erro inesperado";
}
