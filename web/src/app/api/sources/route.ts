import { addSource, listSources } from "@/lib/search";
import { driveFolderId } from "@/lib/search/sources";
import { fail, json, requireMember } from "@/lib/search/http";
import { startSync, syncStatus } from "@/lib/search/jobs";

/** GET /api/sources?orchestraId=… — fontes da orquestra com contagem e status de sincronização. */
export async function GET(req: Request) {
  const orchestraId = new URL(req.url).searchParams.get("orchestraId");
  const auth = await requireMember(orchestraId);
  if ("error" in auth) return auth.error;
  return json((await listSources(orchestraId!)).map((s) => ({ ...s, job: syncStatus(s.id) ?? null })));
}

/**
 * POST /api/sources  { orchestraId, kind: "website"|"gdrive", name, location, category? }
 * Cadastra a fonte e já inicia a primeira sincronização (só admin).
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | { orchestraId?: string; kind?: string; name?: string; location?: string; category?: string }
    | null;
  const auth = await requireMember(body?.orchestraId, { admin: true });
  if ("error" in auth) return auth.error;
  const { kind, name, location, category } = body!;
  if (kind !== "website" && kind !== "gdrive") return fail(400, "kind deve ser 'website' ou 'gdrive'");
  if (!name?.trim() || !location?.trim()) return fail(400, "name e location são obrigatórios");
  if (kind === "website" && !/^https?:\/\//i.test(location)) return fail(400, "Informe a URL completa do site (https://…)");
  if (kind === "gdrive" && !driveFolderId(location) && !/^[\w-]{10,}$/.test(location)) return fail(400, "Cole o link de uma pasta do Google Drive");
  if (category && !["louvor", "orquestra"].includes(category)) return fail(400, "category deve ser 'louvor' ou 'orquestra'");
  const id = await addSource({ orchestraId: body!.orchestraId!, kind, name: name.trim(), location: location.trim(), category, createdBy: auth.user.id });
  return json({ id, job: startSync(id, auth.user.id) }, 201);
}
