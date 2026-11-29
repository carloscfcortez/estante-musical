import { addSource, listSources } from "@/lib/search";
import { driveFolderId } from "@/lib/search/sources";
import { fail, json, requireMember } from "@/lib/search/http";
import { startSync, syncStatus } from "@/lib/search/jobs";

/** GET /api/sources?orchestraId=… — fontes da orquestra com contagem, agenda e progresso. */
export async function GET(req: Request) {
  const orchestraId = new URL(req.url).searchParams.get("orchestraId");
  const auth = await requireMember(orchestraId);
  if ("error" in auth) return auth.error;
  return json((await listSources(orchestraId!)).map(({ sync_lock_until, ...s }) => ({
    ...s,
    job: syncStatus(s.id) ?? (sync_lock_until && new Date(sync_lock_until) > new Date() ? { running: true, done: 0, total: 0 } : null),
  })));
}

/**
 * POST /api/sources  { orchestraId, kind: "website"|"gdrive", name, location, category?, autoSyncHours?, crawlDepth? }
 * Cadastra a fonte e já inicia a primeira indexação (só admin).
 * autoSyncHours: reindexa sozinho a cada N horas (padrão 24, 0 = só manual).
 * crawlDepth: níveis de subpáginas do mesmo site a seguir (0 a 3, padrão 0).
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | { orchestraId?: string; kind?: string; name?: string; location?: string; category?: string; autoSyncHours?: number; crawlDepth?: number }
    | null;
  const auth = await requireMember(body?.orchestraId, { admin: true });
  if ("error" in auth) return auth.error;
  const { kind, name, location, category, autoSyncHours, crawlDepth } = body!;
  if (kind !== "website" && kind !== "gdrive") return fail(400, "kind deve ser 'website' ou 'gdrive'");
  if (!name?.trim() || !location?.trim()) return fail(400, "Informe o nome e o link");
  if (kind === "website" && !/^https?:\/\//i.test(location)) return fail(400, "Informe a URL completa do site (https://…)");
  if (kind === "gdrive" && !driveFolderId(location) && !/^[\w-]{10,}$/.test(location)) return fail(400, "Cole o link de uma pasta do Google Drive");
  if (category && !["louvor", "orquestra"].includes(category)) return fail(400, "category deve ser 'louvor' ou 'orquestra'");
  const id = await addSource({
    orchestraId: body!.orchestraId!, kind, name: name.trim(), location: location.trim(), category,
    createdBy: auth.user.id, autoSyncHours, crawlDepth,
  });
  return json({ id, job: await startSync(id, auth.user.id) }, 201);
}
