import { apiError, json } from "@/lib/api";
import { one, tx } from "@/lib/db";
import { hashPassword, passwordProblem, sha256 } from "@/lib/password";

// Troca a senha usando o token do link (vale 1 hora, uso único).
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { token?: string; password?: string };
  const bad = passwordProblem(b.password);
  if (bad) return apiError(400, bad, undefined, req);
  if (!b.token) return apiError(400, "linkInvalid", undefined, req);

  const r = await one<{ user_id: string }>(
    "SELECT user_id FROM password_resets WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()",
    [sha256(b.token)]
  );
  if (!r) return apiError(400, "resetLinkExpired", undefined, req);

  const hash = await hashPassword(b.password!);
  await tx(async (q) => {
    await q("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, r.user_id]);
    // invalida este e qualquer outro link pendente do usuário
    await q("UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL", [r.user_id]);
  });
  return json({ ok: true });
}
