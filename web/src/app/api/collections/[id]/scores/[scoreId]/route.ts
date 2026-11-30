import { route, json, HttpError } from "@/lib/api";
import { one, sql } from "@/lib/db";
import { loadCollection } from "@/lib/collections";

type Ctx = { params: Promise<{ id: string; scoreId: string }> };

async function check(id: string, scoreId: string, userId: string) {
  const { c } = await loadCollection(id, userId, true);
  const s = await one("SELECT 1 FROM scores WHERE id = $1 AND orchestra_id = $2", [scoreId, c.orchestra_id]);
  if (!s) throw new HttpError(404, "scoreNotFound");
}

// Coloca a partitura na coleção.
export const PUT = route<Ctx>(async (_req, { params }, user) => {
  const { id, scoreId } = await params;
  await check(id, scoreId, user.id);
  await sql("INSERT INTO collection_scores (collection_id, score_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [id, scoreId]);
  return json({ ok: true });
});

// Tira a partitura da coleção.
export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id, scoreId } = await params;
  await check(id, scoreId, user.id);
  await sql("DELETE FROM collection_scores WHERE collection_id = $1 AND score_id = $2", [id, scoreId]);
  return json({ ok: true });
});
