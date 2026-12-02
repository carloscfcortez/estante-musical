import { addSource, listSources } from "@/lib/search";
import { driveFolderId } from "@/lib/search/sources";
import { fail, json, requireMember } from "@/lib/search/http";
import { startSync, syncStatus } from "@/lib/search/jobs";
import { HttpError } from "@/lib/api";
import { resolveSourceCollection } from "@/lib/collections";
import { sql } from "@/lib/db";

/** GET /api/sources?orchestraId=… — fontes da orquestra com contagem, agenda e progresso. */
export async function GET(req: Request) {
  const orchestraId = new URL(req.url).searchParams.get("orchestraId");
  const auth = await requireMember(orchestraId);
  if ("error" in auth) return auth.error;
  // nome da coleção de cada fonte (coleção apagada = sem coleção)
  const names = new Map((await sql<{ id: string; name: string }>(
    "SELECT id, name FROM collections WHERE orchestra_id = $1 AND owner_id IS NULL", [orchestraId])).map((c) => [c.id, c.name]));
  return json((await listSources(orchestraId!)).map(({ sync_lock_until, ...s }) => ({
    ...s,
    collection_id: s.collection_id && names.has(s.collection_id) ? s.collection_id : null,
    collection_name: (s.collection_id && names.get(s.collection_id)) || null,
    job: syncStatus(s.id) ?? (sync_lock_until && new Date(sync_lock_until) > new Date() ? { running: true, done: 0, total: 0 } : null),
  })));
}

/**
 * POST /api/sources  { orchestraId, kind: "website"|"gdrive", name, location, category?, autoSyncHours?, crawlDepth?, collectionId?, collectionName? }
 * Cadastra a fonte e já inicia a primeira indexação (só admin).
 * autoSyncHours: reindexa sozinho a cada N horas (padrão 24, 0 = só manual).
 * crawlDepth: níveis de subpáginas do mesmo site a seguir (0 a 3, padrão 0).
 * collectionId / collectionName: coleção da orquestra onde as partituras indexadas entram (o nome cria a coleção se não existir).
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | { orchestraId?: string; kind?: string; name?: string; location?: string; category?: string; autoSyncHours?: number; crawlDepth?: number; collectionId?: string | null; collectionName?: string | null }
    | null;
  const auth = await requireMember(body?.orchestraId, { admin: true });
  if ("error" in auth) return auth.error;
  const { kind, name, location, category, autoSyncHours, crawlDepth } = body!;
  if (kind !== "website" && kind !== "gdrive") return fail(400, "sourceKindInvalid");
  if (!name?.trim() || !location?.trim()) return fail(400, "sourceNameAndLinkRequired");
  if (kind === "website" && !/^https?:\/\//i.test(location)) return fail(400, "siteUrlRequired");
  if (kind === "gdrive" && !driveFolderId(location) && !/^[\w-]{10,}$/.test(location)) return fail(400, "driveFolderRequired");
  if (category && !["worship", "orchestra"].includes(category)) return fail(400, "categoryInvalid");
  let collectionId: string | null | undefined;
  try { collectionId = await resolveSourceCollection(body!.orchestraId!, auth.user.id, body!); }
  catch (e) { if (e instanceof HttpError) return fail(e.status, e.code, e.params); throw e; }
  const id = await addSource({
    orchestraId: body!.orchestraId!, kind, name: name.trim(), location: location.trim(), category,
    createdBy: auth.user.id, autoSyncHours, crawlDepth, collectionId,
  });
  return json({ id, job: await startSync(id, auth.user.id) }, 201);
}
