import { NextResponse } from "next/server";
import { currentUser, type SessionUser } from "./auth";
import { getMembership } from "./db";
import { can, type Permission } from "./roles";
import { DEFAULT_LOCALE, MESSAGES, requestLocale, type Locale } from "@/i18n/config";
import { translate, type Params } from "@/i18n/messages";

/** Error codes = keys under "errors" in i18n/errors/*.json. Clients translate `code`; `error` is a readable fallback. */
export type ErrorCode = keyof (typeof MESSAGES)["pt-BR"]["errors"];

export class HttpError extends Error {
  constructor(public status: number, public code: ErrorCode, public params?: Params) {
    super(translate(DEFAULT_LOCALE, `errors.${code}`, params));
  }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

export const errorBody = (code: ErrorCode, params?: Params, locale: Locale = DEFAULT_LOCALE) =>
  ({ error: translate(locale, `errors.${code}`, params), code, ...(params ? { params } : {}) });

/** JSON error response, in the request's language when `req` is given. */
export const apiError = (status: number, code: ErrorCode, params?: Params, req?: Request) =>
  json(errorBody(code, params, req ? requestLocale(req) : DEFAULT_LOCALE), status);

// Log de cada chamada da API (terminal do `npm run dev`): método, caminho, status e tempo. Sem query, token ou corpo.
export function logRequest(req: Request, status: number, t0: number, note = "") {
  const ms = Date.now() - t0;
  const line = `[api] ${req.method} ${new URL(req.url).pathname} ${status} ${ms}ms${note ? ` ${note}` : ""}`;
  if (status >= 500 || ms > 3000) console.warn(line); else console.log(line);
}

// Envolve um handler: trata erros e exige login.
export function route<C>(fn: (req: Request, ctx: C, user: SessionUser) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    const t0 = Date.now();
    const res = await (async () => {
      try {
        const user = await currentUser();
        if (!user) throw new HttpError(401, "loginRequired");
        return await fn(req, ctx, user);
      } catch (e) {
        if (e instanceof HttpError) return apiError(e.status, e.code, e.params, req);
        console.error(e);
        return apiError(500, "internal", undefined, req);
      }
    })();
    logRequest(req, res.status, t0);
    return res;
  };
}

// Requires membership and, optionally, a permission (see lib/roles.ts).
export async function requireMember(orchestraId: string, userId: string, permission?: Permission) {
  const m = await getMembership(orchestraId, userId);
  if (!m) throw new HttpError(404, "orchestraNotFound");
  if (permission && !can(m.role, permission)) throw new HttpError(403, "forbidden");
  return m;
}
