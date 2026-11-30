import { route, json, requireMember, HttpError } from "@/lib/api";
import { newId, sql } from "@/lib/db";
import { can } from "@/lib/roles";
import { collectionName, listCollections } from "@/lib/collections";

type Ctx = { params: Promise<{ id: string }> };

// Coleções da orquestra (compartilhadas) + as pessoais do usuário.
export const GET = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const m = await requireMember(id, user.id);
  return json(await listCollections(id, user.id, m.role));
});

// Cria uma coleção: { name, shared } — shared exige arquivista ou acima.
export const POST = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  const m = await requireMember(id, user.id);
  const b = (await req.json().catch(() => ({}))) as { name?: string; shared?: boolean };
  const name = collectionName(b.name);
  if (b.shared && !can(m.role, "manageScores")) throw new HttpError(403, "forbiddenCollections");
  const cid = newId();
  await sql("INSERT INTO collections (id, orchestra_id, owner_id, name, created_by) VALUES ($1, $2, $3, $4, $5)",
    [cid, id, b.shared ? null : user.id, name, user.id]);
  return json({ id: cid }, 201);
});
