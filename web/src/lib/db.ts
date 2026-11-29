import { Pool, type QueryResultRow } from "pg";

// Banco: Neon (PostgreSQL). DATABASE_URL vem do painel do Neon (use a connection string "pooled").
const g = globalThis as unknown as { __pool?: Pool; __schema?: Promise<void> };

export const pool =
  g.__pool ??
  (g.__pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: /sslmode=require|neon\.tech/.test(process.env.DATABASE_URL ?? "") ? { rejectUnauthorized: false } : undefined,
    max: 5,
  }));

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    image TEXT,
    instrument TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS orchestras (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    invite_code TEXT UNIQUE NOT NULL,
    created_by TEXT NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS memberships (
    orchestra_id TEXT NOT NULL REFERENCES orchestras(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'membro', -- 'admin' | 'membro'
    joined_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (orchestra_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS scores (
    id TEXT PRIMARY KEY,
    orchestra_id TEXT NOT NULL REFERENCES orchestras(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    composer TEXT,
    category TEXT NOT NULL DEFAULT 'louvor', -- 'louvor' | 'orquestra'
    instrument TEXT,                         -- chave de INSTRUMENTS (ex.: 'violino')
    tags TEXT,
    source_type TEXT NOT NULL,               -- 'pdf' | 'site' | 'drive'
    source_url TEXT,
    file_key TEXT,                           -- caminho no Firebase Storage
    file_name TEXT,
    text_content TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS scores_orchestra_idx ON scores (orchestra_id);
  ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
  CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
  );
`;

export function ensureSchema() {
  return (g.__schema ??= pool
    .query(SCHEMA)
    .then(() => undefined)
    .catch((e) => {
      g.__schema = undefined;
      throw e;
    }));
}

export async function sql<T extends QueryResultRow = Record<string, unknown>>(text: string, params: unknown[] = []) {
  await ensureSchema();
  return (await pool.query<T>(text, params)).rows;
}

export async function one<T extends QueryResultRow = Record<string, unknown>>(text: string, params: unknown[] = []) {
  return (await sql<T>(text, params))[0] as T | undefined;
}

export async function tx<T>(fn: (q: (text: string, params?: unknown[]) => Promise<unknown>) => Promise<T>) {
  await ensureSchema();
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const r = await fn((t, p) => c.query(t, p));
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}

export const newId = () => crypto.randomUUID();

export function newInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export type User = { id: string; email: string; name: string | null; image: string | null; instrument: string | null };
export type Score = {
  id: string; orchestra_id: string; title: string; composer: string | null;
  category: string; instrument: string | null; tags: string | null;
  source_type: "pdf" | "site" | "drive"; source_url: string | null;
  file_key: string | null; file_name: string | null; created_at: string;
};

export const getUser = (id: string) =>
  one<User>("SELECT id, email, name, image, instrument FROM users WHERE id = $1", [id]);

export const getMembership = (orchestraId: string, userId: string) =>
  one<{ role: string }>("SELECT role FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [orchestraId, userId]);

