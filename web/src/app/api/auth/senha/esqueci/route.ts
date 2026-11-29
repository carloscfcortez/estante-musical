import { json } from "@/lib/api";
import { one, sql } from "@/lib/db";
import { appUrl, sendEmail } from "@/lib/email";
import { isEmail, newResetToken, normalizeEmail, sha256 } from "@/lib/password";
import { clientIp, tooMany } from "@/lib/ratelimit";

const OK = { ok: true, message: "Se o e-mail estiver cadastrado, enviamos um link para criar uma nova senha." };

// Pede o link de redefinição. Sempre responde igual, para não revelar quais e-mails existem.
export async function POST(req: Request) {
  const { email: raw } = (await req.json().catch(() => ({}))) as { email?: string };
  const email = normalizeEmail(raw);
  if (!isEmail(email)) return json({ error: "E-mail inválido." }, 400);
  if (tooMany(`esqueci:${clientIp(req)}`, 10, 60 * 60_000) || tooMany(`esqueci:${email}`, 3, 60 * 60_000)) return json(OK);

  const u = await one<{ id: string; name: string | null }>("SELECT id, name FROM users WHERE lower(email) = $1", [email]);
  if (!u) return json(OK);

  const token = newResetToken();
  await sql("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [sha256(token), u.id]);
  const link = `${appUrl()}/redefinir-senha?token=${token}`;
  const hello = u.name ? `Olá, ${u.name}!` : "Olá!";
  try {
    await sendEmail(
      email,
      "Criar nova senha · Estante Musical",
      `<p>${hello}</p><p>Recebemos um pedido para criar uma nova senha na Estante Musical.</p>
       <p><a href="${link}" style="background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Criar nova senha</a></p>
       <p>O link vale por 1 hora. Se não foi você, ignore este e-mail.</p>`,
      `${hello}\n\nPara criar uma nova senha na Estante Musical, abra:\n${link}\n\nO link vale por 1 hora. Se não foi você, ignore este e-mail.`
    );
  } catch (e) {
    console.error(e);
  }
  return json(OK);
}
