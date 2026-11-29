import { searchScores, searchWorks } from "@/lib/search";
import { fail, json, requireMember } from "@/lib/search/http";

/**
 * GET /api/search?orchestraId=…&q=chuvas de graça&category=louvor&source=drive&instrument=trompete&limit=20&offset=0
 * Resposta: { total, works: Work[], facets }  — ou Score[] com &flat=1.
 * A parte do instrumento do perfil (users.instrument) vem no topo de cada obra (recommended).
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const auth = await requireMember(sp.get("orchestraId"));
  if ("error" in auth) return auth.error;
  const limit = Math.min(Number(sp.get("limit") ?? 20) || 20, 100);
  const params = {
    orchestraId: sp.get("orchestraId")!,
    q: sp.get("q") ?? "",
    userInstrument: sp.get("myInstrument") ?? (auth.user as { instrument?: string | null }).instrument ?? null,
    category: sp.get("category") || undefined,
    source: sp.get("source") || undefined,
    sourceId: sp.get("sourceId") ? Number(sp.get("sourceId")) : undefined,
    instrumentKey: sp.get("instrument") || undefined,
    limit,
    offset: Math.max(Number(sp.get("offset") ?? 0) || 0, 0),
  };
  try {
    return json(sp.get("flat") ? await searchScores(params) : await searchWorks(params));
  } catch (e) {
    return fail(400, "searchInvalid", { detail: (e as Error).message });
  }
}
