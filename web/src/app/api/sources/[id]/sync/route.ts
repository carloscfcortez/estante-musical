import { getSource } from "@/lib/search";
import { fail, json, requireMember } from "@/lib/search/http";
import { startSync, syncStatus } from "@/lib/search/jobs";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/sources/:id/sync — reindexa (novos arquivos entram, removidos saem). 202 + status. */
export async function POST(_req: Request, ctx: Ctx) {
  const src = await getSource(Number((await ctx.params).id));
  if (!src) return fail(404, "Fonte não encontrada");
  if (src.kind === "upload") return fail(400, "Uploads são indexados no envio");
  const auth = await requireMember(src.orchestra_id, { admin: true });
  if ("error" in auth) return auth.error;
  return json(await startSync(src.id, auth.user.id), 202);
}

/** GET /api/sources/:id/sync — progresso { running, done, total, report }. */
export async function GET(_req: Request, ctx: Ctx) {
  const src = await getSource(Number((await ctx.params).id));
  if (!src) return fail(404, "Fonte não encontrada");
  const auth = await requireMember(src.orchestra_id);
  if ("error" in auth) return auth.error;
  return json(syncStatus(src.id) ?? { running: false, last_sync: src.last_sync, report: src.last_report });
}
