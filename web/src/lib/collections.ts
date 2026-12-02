import { HttpError, requireMember } from "./api";
import { newId, one, sql } from "./db";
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

/**
 * Coleção de uma fonte do indexador (sempre da orquestra, nunca pessoal).
 * collectionName: usa a coleção da orquestra com esse nome ou cria uma nova.
 * collectionId: precisa ser coleção da orquestra. null/"" tira a coleção. Nada informado = undefined (não muda).
 */
export async function resolveSourceCollection(
  orchestraId: string, userId: string, b: { collectionId?: string | null; collectionName?: string | null },
): Promise<string | null | undefined> {
  if (b.collectionName != null && String(b.collectionName).trim()) {
    const name = collectionName(b.collectionName);
    const found = await one<{ id: string }>(
      "SELECT id FROM collections WHERE orchestra_id = $1 AND owner_id IS NULL AND lower(name) = lower($2) ORDER BY created_at LIMIT 1",
      [orchestraId, name]);
    if (found) return found.id;
    const id = newId();
    await sql("INSERT INTO collections (id, orchestra_id, owner_id, name, created_by) VALUES ($1, $2, NULL, $3, $4)", [id, orchestraId, name, userId]);
    return id;
  }
  if (b.collectionId === undefined && b.collectionName === undefined) return undefined;
  if (!b.collectionId) return null;
  const c = await one("SELECT 1 FROM collections WHERE id = $1 AND orchestra_id = $2 AND owner_id IS NULL", [b.collectionId, orchestraId]);
  if (!c) throw new HttpError(404, "collectionNotFound");
  return b.collectionId;
}
