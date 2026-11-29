import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { one, sql, newId, getUser } from "./db";
import { normalizeEmail, verifyPassword } from "./password";
import { tooMany } from "./ratelimit";

export async function upsertUser(email: string, name?: string | null, image?: string | null) {
  await sql(
    `INSERT INTO users (id, email, name, image) VALUES ($1,$2,$3,$4)
     ON CONFLICT (email) DO UPDATE SET name = COALESCE(users.name, EXCLUDED.name), image = COALESCE(EXCLUDED.image, users.image)`,
    [newId(), email.trim().toLowerCase(), name ?? null, image ?? null]
  );
  return (await one<{ id: string }>("SELECT id FROM users WHERE email = $1", [email.trim().toLowerCase()]))!.id;
}

export const devLoginEnabled = process.env.DEV_LOGIN === "true" && process.env.NODE_ENV !== "production";
export const googleEnabled = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

const providers: NextAuthOptions["providers"] = [];
if (googleEnabled) {
  providers.push(GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  }));
}
// Login com e-mail e senha (contas criadas em /cadastro).
providers.push(CredentialsProvider({
  id: "password",
  name: "E-mail e senha",
  credentials: { email: { label: "E-mail", type: "email" }, password: { label: "Senha", type: "password" } },
  async authorize(c) {
    const u = await checkPassword(c?.email, c?.password);
    return u ? { id: u.id, email: u.email, name: u.name } : null;
  },
}));
if (devLoginEnabled) {
  providers.push(CredentialsProvider({
    id: "dev",
    name: "Login de teste",
    credentials: { email: { label: "E-mail", type: "email" }, name: { label: "Nome", type: "text" } },
    async authorize(c) {
      if (!c?.email) return null;
      return { id: c.email, email: c.email, name: c.name || c.email.split("@")[0] };
    },
  }));
}

export const authOptions: NextAuthOptions = {
  providers,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.email) token.uid = await upsertUser(user.email, user.name, user.image);
      return token;
    },
    async session({ session, token }) {
      if (session.user) (session.user as { id?: string }).id = token.uid as string;
      return session;
    },
  },
};

export async function checkPassword(email: unknown, password: unknown) {
  const e = normalizeEmail(email);
  if (!e || typeof password !== "string") return null;
  if (tooMany(`login:${e}`, 10, 15 * 60_000)) return null; // 10 tentativas / 15 min por e-mail
  const u = await one<{ id: string; email: string; name: string | null; password_hash: string | null }>(
    "SELECT id, email, name, password_hash FROM users WHERE lower(email) = $1", [e]);
  return u && (await verifyPassword(password, u.password_hash)) ? u : null;
}

// ---- Token do app mobile (Bearer) ----
const secret = () => new TextEncoder().encode(process.env.NEXTAUTH_SECRET || "dev-secret-troque");

export async function issueMobileToken(userId: string) {
  return new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
}

// Valida um id_token do Google vindo do app (expo-auth-session).
// Devolve o motivo exato da recusa, que o app mostra na tela.
export type GoogleTokenResult =
  | { ok: true; email: string; name?: string; picture?: string }
  | { ok: false; reason: "googleUnreachable" | "googleTokenInvalid" | "googleWrongIssuer" | "googleEmailUnverified" }
  | { ok: false; reason: "googleAudience"; aud: string };

export const googleAllowedClientIds = () =>
  [process.env.GOOGLE_CLIENT_ID, ...(process.env.GOOGLE_MOBILE_CLIENT_IDS ?? "").split(",")]
    .map((s) => s?.trim()).filter((s): s is string => !!s);

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleTokenResult> {
  const t0 = Date.now();
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
    signal: AbortSignal.timeout(10_000),
  }).catch((e) => {
    console.warn(`[auth/mobile] não consegui falar com o Google em ${Date.now() - t0}ms:`, (e as Error).message);
    return null;
  });
  if (!res) return { ok: false, reason: "googleUnreachable" };
  console.log(`[auth/mobile] Google tokeninfo ${res.status} em ${Date.now() - t0}ms`);
  if (!res.ok) {
    console.warn("[auth/mobile] id_token do Google inválido ou expirado:", res.status);
    return { ok: false, reason: "googleTokenInvalid" };
  }
  const info = (await res.json()) as { aud: string; iss?: string; email?: string; email_verified?: string | boolean; name?: string; picture?: string };
  if (info.iss && !["accounts.google.com", "https://accounts.google.com"].includes(info.iss)) {
    console.warn(`[auth/mobile] emissor inesperado: ${info.iss}`);
    return { ok: false, reason: "googleWrongIssuer" };
  }
  const allowed = googleAllowedClientIds();
  if (!allowed.includes(info.aud)) {
    console.warn(`[auth/mobile] client ID ${info.aud} não está em GOOGLE_CLIENT_ID / GOOGLE_MOBILE_CLIENT_IDS (aceitos: ${allowed.length})`);
    return { ok: false, reason: "googleAudience", aud: info.aud };
  }
  if (!info.email || String(info.email_verified) !== "true") return { ok: false, reason: "googleEmailUnverified" };
  return { ok: true, email: info.email, name: info.name, picture: info.picture };
}

export type SessionUser = { id: string; instrument: string | null };

export async function currentUser(): Promise<SessionUser | null> {
  const id = await currentUserId();
  if (!id) return null;
  const u = await getUser(id);
  return u ? { id: u.id, instrument: u.instrument } : null;
}

async function currentUserId(): Promise<string | null> {
  const auth = (await headers()).get("authorization");
  if (auth?.startsWith("Bearer ")) {
    try {
      const { payload } = await jwtVerify(auth.slice(7), secret());
      return typeof payload.uid === "string" ? payload.uid : null;
    } catch {
      return null;
    }
  }
  const s = await getServerSession(authOptions);
  const id = (s?.user as { id?: string } | undefined)?.id;
  return id ?? null;
}
