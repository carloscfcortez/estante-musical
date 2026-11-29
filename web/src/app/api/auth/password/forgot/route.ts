import { apiError, json } from "@/lib/api";
import { requestLocale } from "@/i18n/config";
import { translate } from "@/i18n/messages";
import { one, sql } from "@/lib/db";
import { appUrl, sendEmail } from "@/lib/email";
import { isEmail, newResetToken, normalizeEmail, sha256 } from "@/lib/password";
import { clientIp, tooMany } from "@/lib/ratelimit";

// The clients show their own translated confirmation; `message` stays for API users.
const OK = { ok: true, message: "Se o e-mail estiver cadastrado, enviamos um link para criar uma nova senha." };

// Pede o link de redefinição. Sempre responde igual, para não revelar quais e-mails existem.
export async function POST(req: Request) {
  const { email: raw } = (await req.json().catch(() => ({}))) as { email?: string };
  const email = normalizeEmail(raw);
  if (!isEmail(email)) return apiError(400, "emailInvalid", undefined, req);
  if (tooMany(`forgot:${clientIp(req)}`, 10, 60 * 60_000) || tooMany(`forgot:${email}`, 3, 60 * 60_000)) return json(OK);

  const u = await one<{ id: string; name: string | null }>("SELECT id, name FROM users WHERE lower(email) = $1", [email]);
  if (!u) return json(OK);

  const token = newResetToken();
  await sql("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [sha256(token), u.id]);
  const link = `${appUrl()}/reset-password?token=${token}`;
  // E-mail in the language of the request (language cookie on the web, Accept-Language in the app).
  const locale = requestLocale(req);
  const t = (key: string, params?: Record<string, string>) => translate(locale, `email.${key}`, params);
  const esc = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const hello = u.name ? t("helloName", { name: u.name }) : t("hello");
  try {
    await sendEmail(
      email,
      t("resetSubject"),
      `<p>${esc(hello)}</p><p>${t("resetIntro")}</p>
       <p><a href="${link}" style="background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">${t("resetButton")}</a></p>
       <p>${t("resetFooter")}</p>`,
      `${hello}\n\n${t("resetText")}\n${link}\n\n${t("resetFooter")}`
    );
  } catch (e) {
    console.error(e);
  }
  return json(OK);
}
