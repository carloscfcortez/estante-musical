import { cookies, headers } from "next/headers";
import type { DecodedIdToken } from "firebase-admin/auth";
import { one, sql, newId, getUser } from "./db";
import { firebaseAdminConfigured, firebaseAuth } from "./firebase-admin";
import { normalizeEmail, verifyPassword } from "./password";
import { tooMany } from "./ratelimit";

// Authentication is done by Firebase Authentication (Google, Apple, e-mail and password).
// - Web: the browser signs in with the Firebase JS SDK and trades the ID token for an httpOnly
//   session cookie (POST /api/auth/session). Server pages and API routes read that cookie.
// - App: sends the Firebase ID token as `Authorization: Bearer <token>` on every request.
// Users still live in our `users` table (Neon); `users.firebase_uid` links the two.

export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_S = 14 * 24 * 60 * 60; // Firebase's maximum for session cookies

export type SessionUser = { id: string; instrument: string | null };

export type LinkResult = { ok: true; id: string } | { ok: false; code: "emailAlreadyRegistered" | "loginInvalid" };

/**
 * Finds (or creates) our user for a verified Firebase token.
 * An existing account (created before Firebase, e.g. with NextAuth) is linked by e-mail, but only
 * when Firebase vouches for the address (Google/Apple sign-in, or a verified e-mail). Otherwise
 * someone could sign up with a password using another person's e-mail and take over their data.
 */
export async function userForFirebaseToken(t: DecodedIdToken, name?: string | null): Promise<LinkResult> {
  const displayName = name?.trim() || (typeof t.name === "string" ? t.name : null);
  const picture = typeof t.picture === "string" ? t.picture : null;
  const linked = await one<{ id: string }>("SELECT id FROM users WHERE firebase_uid = $1", [t.uid]);
  if (linked) {
    if (name?.trim()) await sql("UPDATE users SET name = COALESCE(NULLIF(name, ''), $2) WHERE id = $1", [linked.id, name.trim()]);
    return { ok: true, id: linked.id };
  }

  const email = normalizeEmail(t.email);
  if (!email) return { ok: false, code: "loginInvalid" };
  const existing = await one<{ id: string }>("SELECT id FROM users WHERE lower(email) = $1", [email]);
  if (existing) {
    if (!t.email_verified) return { ok: false, code: "emailAlreadyRegistered" };
    await sql(
      `UPDATE users SET firebase_uid = $2, name = COALESCE(NULLIF(name, ''), $3), image = COALESCE(image, $4) WHERE id = $1`,
      [existing.id, t.uid, displayName, picture]);
    return { ok: true, id: existing.id };
  }

  const id = newId();
  await sql("INSERT INTO users (id, email, name, image, firebase_uid) VALUES ($1,$2,$3,$4,$5)", [id, email, displayName, picture, t.uid]);
  return { ok: true, id };
}

export async function verifyIdToken(idToken: string): Promise<DecodedIdToken | null> {
  if (!firebaseAdminConfigured()) return null;
  try {
    return await (await firebaseAuth()).verifyIdToken(idToken);
  } catch (e) {
    console.warn("[auth] invalid Firebase ID token:", (e as { code?: string }).code ?? (e as Error).message);
    return null;
  }
}

async function verifySessionCookie(value: string): Promise<DecodedIdToken | null> {
  if (!firebaseAdminConfigured()) return null;
  try {
    return await (await firebaseAuth()).verifySessionCookie(value);
  } catch {
    return null;
  }
}

export async function createSessionCookie(idToken: string) {
  return (await firebaseAuth()).createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_S * 1000 });
}

export async function currentUser(): Promise<SessionUser | null> {
  const id = await currentUserId();
  if (!id) return null;
  const u = await getUser(id);
  return u ? { id: u.id, instrument: u.instrument } : null;
}

async function currentUserId(): Promise<string | null> {
  const auth = (await headers()).get("authorization");
  let token: DecodedIdToken | null = null;
  if (auth?.startsWith("Bearer ")) {
    token = await verifyIdToken(auth.slice(7));
  } else {
    const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
    if (cookie) token = await verifySessionCookie(cookie);
  }
  if (!token) return null;
  const r = await userForFirebaseToken(token);
  return r.ok ? r.id : null;
}

// ---- Accounts created before Firebase (scrypt hash in users.password_hash) ----

async function checkLegacyPassword(email: string, password: string) {
  if (tooMany(`login:${email}`, 10, 15 * 60_000)) return null; // 10 attempts / 15 min per e-mail
  const u = await one<{ id: string; email: string; name: string | null; password_hash: string | null }>(
    "SELECT id, email, name, password_hash FROM users WHERE lower(email) = $1", [email]);
  return u && (await verifyPassword(password, u.password_hash)) ? u : null;
}

const firebaseUserByEmail = async (email: string) =>
  (await firebaseAuth()).getUserByEmail(email).catch(() => null);

/**
 * Moves a pre-Firebase password account into Firebase the first time the person signs in:
 * the client tries Firebase first and, when that fails, calls this with the same e-mail and password.
 * If the old password matches and the e-mail has no Firebase account yet, the Firebase account is
 * created with that password and linked; the client then signs in to Firebase again.
 */
export async function migrateLegacyPassword(rawEmail: unknown, password: unknown): Promise<boolean> {
  const email = normalizeEmail(rawEmail);
  if (!email || typeof password !== "string" || !firebaseAdminConfigured()) return false;
  const u = await checkLegacyPassword(email, password);
  if (!u) return false;
  if (await firebaseUserByEmail(email)) return false; // already in Firebase: its password is the one that counts
  const created = await (await firebaseAuth()).createUser({ email, password, displayName: u.name ?? undefined });
  await sql("UPDATE users SET firebase_uid = $2, password_hash = NULL WHERE id = $1", [u.id, created.uid]);
  console.log("[auth] legacy password account moved to Firebase");
  return true;
}

/**
 * "Forgot password" for accounts that are not in Firebase yet: creates the Firebase account
 * (without a password) so the Firebase reset e-mail can reach it. The client sends the e-mail.
 */
export async function prepareFirebaseReset(rawEmail: unknown) {
  const email = normalizeEmail(rawEmail);
  if (!email || !firebaseAdminConfigured()) return;
  const u = await one<{ id: string; name: string | null; firebase_uid: string | null }>(
    "SELECT id, name, firebase_uid FROM users WHERE lower(email) = $1", [email]);
  if (!u || u.firebase_uid || (await firebaseUserByEmail(email))) return;
  const created = await (await firebaseAuth()).createUser({ email, displayName: u.name ?? undefined });
  await sql("UPDATE users SET firebase_uid = $2, password_hash = NULL WHERE id = $1", [u.id, created.uid]);
}

/** Removes the person's Firebase account (after our own data was deleted). Best effort. */
export async function deleteFirebaseUser(firebaseUid: string | null, email: string) {
  if (!firebaseAdminConfigured()) return;
  try {
    const auth = await firebaseAuth();
    const uid = firebaseUid ?? (await firebaseUserByEmail(normalizeEmail(email)))?.uid;
    if (uid) await auth.deleteUser(uid);
  } catch (e) {
    console.error("[auth] could not delete Firebase user:", (e as Error).message);
  }
}
