import { deleteSource, getSource, updateSource } from "@/lib/search";
import { fail, json, requireMember } from "@/lib/search/http";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/sources/:id  { name?, category?, autoSyncHours?, crawlDepth? } (só admin) */
export async function PATCH(req: Request, ctx: Ctx) {
  const src = await getSource(Number((await ctx.params).id));
  if (!src) return fail(404, "Fonte não encontrada");
  const auth = await requireMember(src.orchestra_id, { admin: true });
  if ("error" in auth) return auth.error;
  const b = (await req.json().catch(() => ({}))) as { name?: string; category?: string; autoSyncHours?: number; crawlDepth?: number };
  if (b.category && !["louvor", "orquestra"].includes(b.category)) return fail(400, "category deve ser 'louvor' ou 'orquestra'");
  await updateSource(src.id, b);
  return json(await getSource(src.id));
}

/** DELETE /api/sources/:id — remove a fonte e as partituras indexadas por ela (só admin). */
export async function DELETE(_req: Request, ctx: Ctx) {
  const src = await getSource(Number((await ctx.params).id));
  if (!src) return fail(404, "Fonte não encontrada");
  const auth = await requireMember(src.orchestra_id, { admin: true });
  if ("error" in auth) return auth.error;
  await deleteSource(src.id);
  return json({ ok: true });
}
