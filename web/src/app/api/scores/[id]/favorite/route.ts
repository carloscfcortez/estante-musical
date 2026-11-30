import { route, json, requireMember, HttpError } from "@/lib/api";
import { one, sql } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

async function check(id: string, userId: string) {
  const s = await one<{ orchestra_id: string }>("SELECT orchestra_id FROM scores WHERE id = $1", [id]);
  if (!s) throw new HttpError(404, "scoreNotFound");
  await requireMember(s.orchestra_id, userId);
}

// Marca a partitura como favorita do usuário logado.
export const PUT = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  await check(id, user.id);
  await sql("INSERT INTO score_favorites (user_id, score_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [user.id, id]);
  return json({ favorite: true });
});

// Remove dos favoritos.
export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  await check(id, user.id);
  await sql("DELETE FROM score_favorites WHERE user_id = $1 AND score_id = $2", [user.id, id]);
  return json({ favorite: false });
});
