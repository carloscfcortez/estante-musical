import { route, json, HttpError } from "@/lib/api";
import { sql } from "@/lib/db";
import { loadCollection } from "@/lib/collections";

type Ctx = { params: Promise<{ id: string }> };

// IDs das partituras da coleção (para marcar quais já estão nela).
export const GET = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  await loadCollection(id, user.id);
  const rows = await sql<{ score_id: string }>("SELECT score_id FROM collection_scores WHERE collection_id = $1", [id]);
  return json({ score_ids: rows.map((r) => r.score_id) });
});

// Coloca várias partituras na coleção de uma vez: { scoreIds: string[] }. Ignora as que não são da orquestra.
export const POST = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  const { c } = await loadCollection(id, user.id, true);
  const b = (await req.json().catch(() => ({}))) as { scoreIds?: unknown };
  const ids = Array.isArray(b.scoreIds) ? [...new Set(b.scoreIds.filter((x): x is string => typeof x === "string"))].slice(0, 500) : [];
  if (!ids.length) throw new HttpError(400, "scoreNotFound");
  const added = await sql(
    `INSERT INTO collection_scores (collection_id, score_id)
     SELECT $1, s.id FROM scores s WHERE s.id = ANY($2::text[]) AND s.orchestra_id = $3
     ON CONFLICT DO NOTHING RETURNING score_id`,
    [id, ids, c.orchestra_id]
  );
  return json({ added: added.length });
});

// DELETE { scoreIds: string[] }: tira várias partituras da coleção (ex.: todas as partes de um hino). Devolve { removed }.
export const DELETE = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  await loadCollection(id, user.id, true);
  const b = (await req.json().catch(() => ({}))) as { scoreIds?: unknown };
  const ids = Array.isArray(b.scoreIds) ? [...new Set(b.scoreIds.filter((x): x is string => typeof x === "string"))].slice(0, 500) : [];
  if (!ids.length) throw new HttpError(400, "scoreNotFound");
  const removed = await sql(
    "DELETE FROM collection_scores WHERE collection_id = $1 AND score_id = ANY($2::text[]) RETURNING score_id",
    [id, ids]
  );
  return json({ removed: removed.length });
});
