import { apiError, json } from "@/lib/api";
import { migrateLegacyPassword } from "@/lib/auth";
import { clientIp, tooMany } from "@/lib/ratelimit";

// First sign-in of an account created before Firebase Authentication (password stored by us).
// The client calls this when Firebase rejects the e-mail and password, then tries Firebase again.
export async function POST(req: Request) {
  if (tooMany(`legacy:${clientIp(req)}`, 20, 15 * 60_000)) return apiError(429, "tooManyAttempts", undefined, req);
  const b = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  if (!(await migrateLegacyPassword(b.email, b.password))) return apiError(401, "wrongCredentials", undefined, req);
  return json({ ok: true });
}
