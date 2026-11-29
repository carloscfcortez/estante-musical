import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { one, sql, newId, getUser } from "./db";

export async function upsertUser(email: string, name?: string | null, image?: string | null) {
  await sql(
    `INSERT INTO users (id, email, name, image) VALUES ($1,$2,$3,$4)
     ON CONFLICT (email) DO UPDATE SET name = COALESCE(users.name, EXCLUDED.name), image = COALESCE(EXCLUDED.image, users.image)`,
    [newId(), email, name ?? null, image ?? null]
  );
  return (await one<{ id: string }>("SELECT id FROM users WHERE email = $1", [email]))!.id;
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
export async function verifyGoogleIdToken(idToken: string) {
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
  if (!res.ok) return null;
  const info = (await res.json()) as { aud: string; email?: string; email_verified?: string; name?: string; picture?: string };
  const allowed = [process.env.GOOGLE_CLIENT_ID, ...(process.env.GOOGLE_MOBILE_CLIENT_IDS ?? "").split(",")]
    .map((s) => s?.trim()).filter(Boolean);
  if (!allowed.includes(info.aud) || !info.email || info.email_verified !== "true") return null;
  return info;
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
