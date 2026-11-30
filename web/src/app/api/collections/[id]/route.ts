import { route, json } from "@/lib/api";
import { sql } from "@/lib/db";
import { collectionName, loadCollection } from "@/lib/collections";

type Ctx = { params: Promise<{ id: string }> };

// Renomeia: { name }.
export const PATCH = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  await loadCollection(id, user.id, true);
  const b = (await req.json().catch(() => ({}))) as { name?: string };
  await sql("UPDATE collections SET name = $1 WHERE id = $2", [collectionName(b.name), id]);
  return json({ ok: true });
});

// Apaga a coleção (as partituras continuam na orquestra).
export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  await loadCollection(id, user.id, true);
  await sql("DELETE FROM collections WHERE id = $1", [id]);
  return json({ ok: true });
});
