import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getMembership } from "@/lib/db";
import { can } from "@/lib/roles";
import { errorBody, type ErrorCode } from "@/lib/api";
import type { Params } from "@/i18n/messages";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status });
/** Error with a code from i18n "errors.*" (see lib/api.ts). */
export const fail = (status: number, code: ErrorCode, params?: Params) => NextResponse.json(errorBody(code, params), { status });

/** Usuário logado e membro da orquestra (com permissão de fontes, se pedido). Web (cookie) e mobile (Bearer). */
export async function requireMember(orchestraId: string | null | undefined, opts: { admin?: boolean } = {}) {
  const user = await currentUser();
  if (!user) return { error: fail(401, "loginRequired") } as const;
  if (!orchestraId) return { error: fail(400, "orchestraIdRequired") } as const;
  const m = await getMembership(orchestraId, user.id);
  if (!m) return { error: fail(403, "notMember") } as const;
  if (opts.admin && !can(m.role, "manageSources")) return { error: fail(403, "forbiddenSources") } as const;
  return { user, membership: m } as const;
}
