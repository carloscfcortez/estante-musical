import { deleteSource, getSource } from "@/lib/search";
import { fail, json, requireMember } from "@/lib/search/http";

/** DELETE /api/sources/:id — remove a fonte e as partituras indexadas por ela (só admin). */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const src = await getSource(Number((await ctx.params).id));
  if (!src) return fail(404, "Fonte não encontrada");
  const auth = await requireMember(src.orchestra_id, { admin: true });
  if ("error" in auth) return auth.error;
  await deleteSource(src.id);
  return json({ ok: true });
}
