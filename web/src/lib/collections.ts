import { HttpError, requireMember } from "./api";
import { one, sql } from "./db";
import { can } from "./roles";

export type Collection = { id: string; orchestra_id: string; name: string; shared: boolean; score_count: number; can_edit: boolean };

type Row = { id: string; orchestra_id: string; owner_id: string | null; name: string };

/** Coleções que o usuário vê na orquestra: as compartilhadas e as pessoais dele. */
export async function listCollections(orchestraId: string, userId: string, role: string): Promise<Collection[]> {
  const rows = await sql<Row & { score_count: number }>(
    `SELECT c.id, c.orchestra_id, c.owner_id, c.name,
            (SELECT count(*)::int FROM collection_scores cs WHERE cs.collection_id = c.id) AS score_count
     FROM collections c
     WHERE c.orchestra_id = $1 AND (c.owner_id IS NULL OR c.owner_id = $2)
     ORDER BY c.owner_id IS NOT NULL, lower(c.name)`,
    [orchestraId, userId]
  );
  return rows.map((r) => ({
    id: r.id, orchestra_id: r.orchestra_id, name: r.name, shared: r.owner_id === null, score_count: r.score_count,
    can_edit: r.owner_id === null ? can(role, "manageScores") : r.owner_id === userId,
  }));
}

/** Carrega uma coleção que o usuário pode ver; com `edit`, exige poder alterá-la. */
export async function loadCollection(id: string, userId: string, edit = false) {
  const c = await one<Row>("SELECT id, orchestra_id, owner_id, name FROM collections WHERE id = $1", [id]);
  if (!c || (c.owner_id !== null && c.owner_id !== userId)) throw new HttpError(404, "collectionNotFound");
  const m = await requireMember(c.orchestra_id, userId);
  if (edit && c.owner_id === null && !can(m.role, "manageScores")) throw new HttpError(403, "forbiddenCollections");
  return { c, m };
}

export function collectionName(v: unknown) {
  const name = String(v ?? "").trim();
  if (!name) throw new HttpError(400, "collectionNameRequired");
  if (name.length > 80) throw new HttpError(400, "nameTooLong");
  return name;
}
