import { ensureSchema, pool, sql } from "./db";

// Convites por e-mail para quem ainda não tem conta. A tabela fica aqui (e não em db.ts)
// para não misturar com o schema principal; é criada na primeira chamada.
const g = globalThis as unknown as { __invitesSchema?: Promise<void> };

export function ensureInvites() {
  return (g.__invitesSchema ??= ensureSchema().then(() => pool
    .query(`
      CREATE TABLE IF NOT EXISTS orchestra_invites (
        orchestra_id TEXT NOT NULL REFERENCES orchestras(id) ON DELETE CASCADE,
        email TEXT NOT NULL,
        invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT now(),
        PRIMARY KEY (orchestra_id, email)
      );
      CREATE INDEX IF NOT EXISTS orchestra_invites_email_idx ON orchestra_invites (email);
    `))
    .then(() => undefined)
    .catch((e) => { g.__invitesSchema = undefined; throw e; }));
}

export const normEmail = (e: string) => e.trim().toLowerCase();
export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function listInvites(orchestraId: string) {
  await ensureInvites();
  return sql<{ email: string; created_at: string }>(
    "SELECT email, created_at FROM orchestra_invites WHERE orchestra_id = $1 ORDER BY created_at", [orchestraId]);
}

export async function addInvite(orchestraId: string, email: string, by: string) {
  await ensureInvites();
  await sql("INSERT INTO orchestra_invites (orchestra_id, email, invited_by) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
    [orchestraId, email, by]);
}

export async function removeInvite(orchestraId: string, email: string) {
  await ensureInvites();
  await sql("DELETE FROM orchestra_invites WHERE orchestra_id = $1 AND email = $2", [orchestraId, email]);
}

// Quando a pessoa convidada entra no app, vira membro das orquestras que a convidaram.
export async function claimInvites(userId: string) {
  await ensureInvites();
  await sql(
    `WITH c AS (
       DELETE FROM orchestra_invites i USING users u
       WHERE u.id = $1 AND i.email = lower(u.email) RETURNING i.orchestra_id
     )
     INSERT INTO memberships (orchestra_id, user_id, role)
     SELECT orchestra_id, $1, 'musician' FROM c ON CONFLICT DO NOTHING`,
    [userId]);
}
