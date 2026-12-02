import { Pool, type QueryResultRow } from "pg";
import { PRICING_ENABLED } from "./features";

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
    role TEXT NOT NULL DEFAULT 'musician', -- 'owner' | 'admin' | 'librarian' | 'musician' (lib/roles.ts)
    joined_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (orchestra_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS scores (
    id TEXT PRIMARY KEY,
    orchestra_id TEXT NOT NULL REFERENCES orchestras(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    composer TEXT,
    category TEXT NOT NULL DEFAULT 'worship', -- 'worship' | 'orchestra'
    instrument TEXT,                         -- chave de INSTRUMENTS (ex.: 'violin')
    tags TEXT,
    source_type TEXT NOT NULL,               -- 'pdf' | 'image' | 'text' | 'site' | 'drive'
    source_url TEXT,
    file_key TEXT,                           -- caminho no Firebase Storage
    file_name TEXT,
    text_content TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS scores_orchestra_idx ON scores (orchestra_id);
  ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
  CREATE TABLE IF NOT EXISTS score_favorites (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    score_id TEXT NOT NULL REFERENCES scores(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, score_id)
  );
  -- owner_id NULL = coleção da orquestra (todos veem); preenchido = coleção pessoal desse usuário
  CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    orchestra_id TEXT NOT NULL REFERENCES orchestras(id) ON DELETE CASCADE,
    owner_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS collections_orchestra_idx ON collections (orchestra_id);
  CREATE TABLE IF NOT EXISTS collection_scores (
    collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    score_id TEXT NOT NULL REFERENCES scores(id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (collection_id, score_id)
  );
  -- última vez que cada usuário abriu cada partitura (tela inicial: "Abertas recentemente")
  CREATE TABLE IF NOT EXISTS score_views (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    score_id TEXT NOT NULL REFERENCES scores(id) ON DELETE CASCADE,
    viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, score_id)
  );
  CREATE INDEX IF NOT EXISTS score_views_recent ON score_views (user_id, viewed_at DESC);

  -- Plans (lib/plans.ts). Additive only: existing rows get 'free', then migration 003 marks them as grandfathered Pro.
  ALTER TABLE orchestras ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'free'; -- 'free' | 'pro'
  ALTER TABLE orchestras ADD COLUMN IF NOT EXISTS plan_source TEXT;  -- 'default' | 'grandfathered' | 'manual' | 'stripe'
  ALTER TABLE orchestras ADD COLUMN IF NOT EXISTS plan_updated_at TIMESTAMPTZ;
  ALTER TABLE orchestras ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
  ALTER TABLE orchestras ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;
  ALTER TABLE scores ADD COLUMN IF NOT EXISTS file_size BIGINT;    -- bytes of the uploaded PDF (NULL for links)
  -- Image scores: one stored file per page (file_key = first page). Text scores: sanitized HTML.
  ALTER TABLE scores ADD COLUMN IF NOT EXISTS page_keys TEXT[];
  ALTER TABLE scores ADD COLUMN IF NOT EXISTS content_html TEXT;

  -- Firebase Authentication: users are linked to their Firebase account on first login (lib/auth.ts).
  ALTER TABLE users ADD COLUMN IF NOT EXISTS firebase_uid TEXT;
  CREATE UNIQUE INDEX IF NOT EXISTS users_firebase_uid_idx ON users (firebase_uid);

  -- Legacy (before Firebase Authentication); kept so old rows and account deletion keep working.
  CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
  );
`;

// Migrações únicas de dados. Cada uma roda uma vez (registrada em schema_migrations), dentro de uma transação.
const INSTRUMENT_KEYS_SQL = `(VALUES
      ('grade','full-score'),
      ('cifra','chords'),
      ('flautim','piccolo'),
      ('flauta','flute'),
      ('corne-ingles','english-horn'),
      ('clarone','bass-clarinet'),
      ('clarinete','clarinet'),
      ('fagote','bassoon'),
      ('sax-soprano','soprano-sax'),
      ('sax-alto','alto-sax'),
      ('sax-tenor','tenor-sax'),
      ('sax-baritono','baritone-sax'),
      ('trombone-baixo','bass-trombone'),
      ('trompa','french-horn'),
      ('trompete','trumpet'),
      ('bombardino','euphonium'),
      ('timpano','timpani'),
      ('bateria','drums'),
      ('pratos','cymbals'),
      ('percussao','percussion'),
      ('baixo','bass-guitar'),
      ('violino','violin'),
      ('violoncelo','cello'),
      ('contrabaixo','double-bass'),
      ('violao','acoustic-guitar'),
      ('guitarra','electric-guitar'),
      ('orgao','organ'),
      ('teclado','keyboard'),
      ('voz','vocals')
    ) AS k(old_key, new_key)`;

const MIGRATIONS: { id: string; run: (q: (t: string) => Promise<unknown>, hasColumn: (t: string, c: string) => Promise<boolean>) => Promise<void> }[] = [
  {
    // Valores em português -> inglês (papéis, categorias e chaves de instrumento).
    id: "001_english_values",
    run: async (q, hasColumn) => {
      await q("ALTER TABLE memberships ALTER COLUMN role SET DEFAULT 'member'");
      await q("UPDATE memberships SET role = 'member' WHERE role = 'membro'");
      await q("ALTER TABLE scores ALTER COLUMN category SET DEFAULT 'worship'");
      await q("UPDATE scores SET category = CASE category WHEN 'louvor' THEN 'worship' WHEN 'orquestra' THEN 'orchestra' ELSE category END WHERE category IN ('louvor','orquestra')");
      if (await hasColumn("sources", "category")) {
        await q("ALTER TABLE sources ALTER COLUMN category SET DEFAULT 'worship'");
        await q("UPDATE sources SET category = CASE category WHEN 'louvor' THEN 'worship' WHEN 'orquestra' THEN 'orchestra' ELSE category END WHERE category IN ('louvor','orquestra')");
      }
      // users.instrument = "chave" ou "chave:parte"
      await q(`UPDATE users u SET instrument = k.new_key || substring(u.instrument from position(':' in u.instrument || ':'))
               FROM ${INSTRUMENT_KEYS_SQL} WHERE split_part(u.instrument, ':', 1) = k.old_key`);
      if (await hasColumn("scores", "instrument_key"))
        await q(`UPDATE scores s SET instrument_key = k.new_key FROM ${INSTRUMENT_KEYS_SQL} WHERE s.instrument_key = k.old_key`);
      await q(`UPDATE scores s SET instrument = k.new_key FROM ${INSTRUMENT_KEYS_SQL} WHERE s.instrument = k.old_key`);
    },
  },
  {
    // admin|member -> owner|admin|librarian|musician. The creator becomes owner.
    id: "002_roles",
    run: async (q) => {
      await q("ALTER TABLE memberships ALTER COLUMN role SET DEFAULT 'musician'");
      await q("UPDATE memberships SET role = 'musician' WHERE role IN ('member', 'membro')");
      await q(`UPDATE memberships m SET role = 'owner' FROM orchestras o
               WHERE o.id = m.orchestra_id AND o.created_by = m.user_id`);
    },
  },
  // Plans: orchestras created before plans were turned on keep everything (Pro, "grandfathered").
  // Only runs with NEXT_PUBLIC_PRICING_ENABLED=true; while the flag is off new orchestras keep plan_source NULL.
  // 004 repeats 003 for databases where 003 already ran before the flag existed.
  ...(PRICING_ENABLED ? ["003_plans_grandfather", "004_plans_grandfather_on_enable"] : []).map((id) => ({
    id,
    run: async (q: (t: string) => Promise<unknown>) => {
      await q("UPDATE orchestras SET plan = 'pro', plan_source = 'grandfathered', plan_updated_at = now() WHERE plan = 'free' AND plan_source IS NULL");
    },
  })),
];

async function runMigrations() {
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT now())");
  const done = new Set((await pool.query<{ id: string }>("SELECT id FROM schema_migrations")).rows.map((r) => r.id));
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      // evita rodar duas vezes com vários servidores subindo juntos
      await c.query("SELECT pg_advisory_xact_lock(hashtext('schema_migrations'))");
      const again = await c.query("SELECT 1 FROM schema_migrations WHERE id = $1", [m.id]);
      if (!again.rowCount) {
        const q = (t: string) => c.query(t);
        const hasColumn = async (t: string, col: string) =>
          !!(await c.query("SELECT 1 FROM information_schema.columns WHERE table_name = $1 AND column_name = $2", [t, col])).rowCount;
        await m.run(q, hasColumn);
        await c.query("INSERT INTO schema_migrations (id) VALUES ($1)", [m.id]);
      }
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    } finally {
      c.release();
    }
  }
}

export function ensureSchema() {
  return (g.__schema ??= pool
    .query(SCHEMA)
    .then(runMigrations)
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
export type SourceType = "pdf" | "image" | "text" | "site" | "drive";
export type Score = {
  id: string; orchestra_id: string; title: string; composer: string | null;
  category: string; instrument: string | null; tags: string | null;
  source_type: SourceType; source_url: string | null;
  file_key: string | null; file_name: string | null; created_at: string;
};

export const getUser = (id: string) =>
  one<User>("SELECT id, email, name, image, instrument FROM users WHERE id = $1", [id]);

export const getMembership = (orchestraId: string, userId: string) =>
  one<{ role: string }>("SELECT role FROM memberships WHERE orchestra_id = $1 AND user_id = $2", [orchestraId, userId]);

