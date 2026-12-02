import { NextResponse } from "next/server";
import { apiError, json, logRequest } from "@/lib/api";
import { createSessionCookie, SESSION_COOKIE, SESSION_MAX_AGE_S, userForFirebaseToken, verifyIdToken } from "@/lib/auth";

// Called right after a Firebase sign-in (web and app) with the Firebase ID token.
// Finds or creates our user (linking older accounts by e-mail) and reports problems with a stable code.
// Web: { cookie: true } also sets the httpOnly session cookie used by server pages and the API.
// { name } fills the name of accounts created with e-mail and password.
export async function POST(req: Request) {
  const t0 = Date.now();
  const res = await signIn(req);
  logRequest(req, res.status, t0);
  return res;
}

async function signIn(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { idToken?: string; name?: string; cookie?: boolean };
  if (!b.idToken) return apiError(401, "loginMissingCredentials", undefined, req);
  const token = await verifyIdToken(b.idToken);
  if (!token) return apiError(401, "loginInvalid", undefined, req);
  const user = await userForFirebaseToken(token, typeof b.name === "string" ? b.name.slice(0, 120) : null);
  if (!user.ok) return apiError(user.code === "loginInvalid" ? 401 : 409, user.code, undefined, req);
  if (!b.cookie) return json({ ok: true });

  // Firebase only creates session cookies from a recent sign-in.
  if (Date.now() / 1000 - token.auth_time > 5 * 60) return apiError(401, "loginInvalid", undefined, req);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionCookie(b.idToken), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
  });
  return res;
}

// Web sign-out.
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
