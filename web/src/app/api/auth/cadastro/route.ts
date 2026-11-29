import { json } from "@/lib/api";
import { one, sql, newId } from "@/lib/db";
import { hashPassword, isEmail, normalizeEmail, passwordProblem } from "@/lib/password";
import { clientIp, tooMany } from "@/lib/ratelimit";

// Cadastro com e-mail e senha. Depois do cadastro, o cliente faz login normalmente
// (web: signIn("senha"); app: POST /api/auth/mobile { email, password }).
export async function POST(req: Request) {
  if (tooMany(`cadastro:${clientIp(req)}`, 10, 60 * 60_000)) return json({ error: "Muitas tentativas. Tente mais tarde." }, 429);
  const b = (await req.json().catch(() => ({}))) as { name?: string; email?: string; password?: string };
  const name = (b.name ?? "").trim();
  const email = normalizeEmail(b.email);
  if (!name) return json({ error: "Informe seu nome." }, 400);
  if (!isEmail(email)) return json({ error: "E-mail inválido." }, 400);
  const bad = passwordProblem(b.password);
  if (bad) return json({ error: bad }, 400);

  const existing = await one<{ password_hash: string | null }>("SELECT password_hash FROM users WHERE lower(email) = $1", [email]);
  if (existing) {
    return json({
      error: existing.password_hash
        ? "Este e-mail já tem cadastro. Entre ou use \"Esqueci minha senha\"."
        : "Este e-mail já entra com Google. Entre com Google, ou use \"Esqueci minha senha\" para criar uma senha.",
    }, 409);
  }
  await sql("INSERT INTO users (id, email, name, password_hash) VALUES ($1,$2,$3,$4)", [
    newId(), email, name, await hashPassword(b.password!),
  ]);
  return json({ ok: true }, 201);
}
