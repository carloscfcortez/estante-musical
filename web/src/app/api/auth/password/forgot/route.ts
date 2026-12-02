import { apiError, json } from "@/lib/api";
import { prepareFirebaseReset } from "@/lib/auth";
import { isEmail, normalizeEmail } from "@/lib/password";
import { clientIp, tooMany } from "@/lib/ratelimit";

// "Forgot password", step 1. Accounts created before Firebase Authentication get a Firebase
// account here, so the reset e-mail that the client then asks Firebase to send can reach them.
// Always answers the same way, so it does not reveal which e-mails exist.
export async function POST(req: Request) {
  const { email: raw } = (await req.json().catch(() => ({}))) as { email?: string };
  const email = normalizeEmail(raw);
  if (!isEmail(email)) return apiError(400, "emailInvalid", undefined, req);
  if (!tooMany(`forgot:${clientIp(req)}`, 10, 60 * 60_000) && !tooMany(`forgot:${email}`, 3, 60 * 60_000)) {
    await prepareFirebaseReset(email).catch((e) => console.error("[auth] forgot:", (e as Error).message));
  }
  return json({ ok: true });
}
