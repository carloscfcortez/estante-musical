import { deleteSource, getSource, linkSourceCollection, updateSource } from "@/lib/search";
import { HttpError } from "@/lib/api";
import { resolveSourceCollection } from "@/lib/collections";
import { fail, json, requireMember } from "@/lib/search/http";

type Ctx = { params: Promise<{ id: string }> };

/**
 * PATCH /api/sources/:id  { name?, category?, autoSyncHours?, crawlDepth?, collectionId?, collectionName? } (só admin)
 * Ao escolher uma coleção, as partituras que a fonte já indexou entram nela na hora.
 */
export async function PATCH(req: Request, ctx: Ctx) {
  const src = await getSource(Number((await ctx.params).id));
  if (!src) return fail(404, "sourceNotFound");
  const auth = await requireMember(src.orchestra_id, { admin: true });
  if ("error" in auth) return auth.error;
  const b = (await req.json().catch(() => ({}))) as { name?: string; category?: string; autoSyncHours?: number; crawlDepth?: number; collectionId?: string | null; collectionName?: string | null };
  if (b.category && !["worship", "orchestra"].includes(b.category)) return fail(400, "categoryInvalid");
  let collectionId: string | null | undefined;
  try { collectionId = await resolveSourceCollection(src.orchestra_id, auth.user.id, b); }
  catch (e) { if (e instanceof HttpError) return fail(e.status, e.code, e.params); throw e; }
  await updateSource(src.id, { ...b, collectionId });
  if (collectionId) await linkSourceCollection(src.id);
  return json(await getSource(src.id));
}

/** DELETE /api/sources/:id — remove a fonte e as partituras indexadas por ela (só admin). */
export async function DELETE(_req: Request, ctx: Ctx) {
  const src = await getSource(Number((await ctx.params).id));
  if (!src) return fail(404, "sourceNotFound");
  const auth = await requireMember(src.orchestra_id, { admin: true });
  if ("error" in auth) return auth.error;
  await deleteSource(src.id);
  return json({ ok: true });
}
