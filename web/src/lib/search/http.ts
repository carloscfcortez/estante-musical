import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getMembership } from "@/lib/db";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status });
export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Usuário logado e membro da orquestra (admin, se pedido). Web (cookie) e mobile (Bearer). */
export async function requireMember(orchestraId: string | null | undefined, opts: { admin?: boolean } = {}) {
  const user = await currentUser();
  if (!user) return { error: fail(401, "Faça login") } as const;
  if (!orchestraId) return { error: fail(400, "orchestraId é obrigatório") } as const;
  const m = await getMembership(orchestraId, user.id);
  if (!m) return { error: fail(403, "Você não faz parte desta orquestra") } as const;
  if (opts.admin && m.role !== "admin") return { error: fail(403, "Só administradores gerenciam fontes") } as const;
  return { user, membership: m } as const;
}
