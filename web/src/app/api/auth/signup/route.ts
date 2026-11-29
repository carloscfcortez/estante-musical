import { apiError, json } from "@/lib/api";
import { one, sql, newId } from "@/lib/db";
import { hashPassword, isEmail, normalizeEmail, passwordProblem } from "@/lib/password";
import { clientIp, tooMany } from "@/lib/ratelimit";

// Cadastro com e-mail e senha. Depois do cadastro, o cliente faz login normalmente
// (web: signIn("senha"); app: POST /api/auth/mobile { email, password }).
export async function POST(req: Request) {
  if (tooMany(`signup:${clientIp(req)}`, 10, 60 * 60_000)) return apiError(429, "tooManyAttempts", undefined, req);
  const b = (await req.json().catch(() => ({}))) as { name?: string; email?: string; password?: string };
  const name = (b.name ?? "").trim();
  const email = normalizeEmail(b.email);
  if (!name) return apiError(400, "yourNameRequired", undefined, req);
  if (!isEmail(email)) return apiError(400, "emailInvalid", undefined, req);
  const bad = passwordProblem(b.password);
  if (bad) return apiError(400, bad, undefined, req);

  const existing = await one<{ password_hash: string | null }>("SELECT password_hash FROM users WHERE lower(email) = $1", [email]);
  if (existing) {
    return apiError(409, existing.password_hash ? "emailTakenPassword" : "emailTakenGoogle", undefined, req);
  }
  await sql("INSERT INTO users (id, email, name, password_hash) VALUES ($1,$2,$3,$4)", [
    newId(), email, name, await hashPassword(b.password!),
  ]);
  return json({ ok: true }, 201);
}
