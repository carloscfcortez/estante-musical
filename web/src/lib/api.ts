import { NextResponse } from "next/server";
import { currentUser, type SessionUser } from "./auth";
import { getMembership } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

// Envolve um handler: trata erros e exige login.
export function route<C>(fn: (req: Request, ctx: C, user: SessionUser) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    try {
      const user = await currentUser();
      if (!user) throw new HttpError(401, "Faça login.");
      return await fn(req, ctx, user);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: "Erro interno." }, 500);
    }
  };
}

export async function requireMember(orchestraId: string, userId: string, admin = false) {
  const m = await getMembership(orchestraId, userId);
  if (!m) throw new HttpError(404, "Orquestra não encontrada.");
  if (admin && m.role !== "admin") throw new HttpError(403, "Apenas administradores.");
  return m;
}
