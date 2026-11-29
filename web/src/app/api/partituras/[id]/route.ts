import { route, json, requireMember, HttpError } from "@/lib/api";
import { one, sql, type Score } from "@/lib/db";
import { embedUrl } from "@/lib/sources";
import { deletePdf } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

async function load(id: string, userId: string) {
  const s = await one<Score & { created_by: string }>(
    `SELECT id, orchestra_id, title, composer, category, instrument, tags, source_type, source_url, file_key, file_name, created_by, created_at
     FROM scores WHERE id = $1`,
    [id]
  );
  if (!s) throw new HttpError(404, "Partitura não encontrada.");
  const m = await requireMember(s.orchestra_id, userId);
  return { s, m };
}

export const GET = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const { s, m } = await load(id, user.id);
  const { file_key: _k, ...rest } = s;
  return json({
    ...rest,
    embed_url: s.source_url ? embedUrl(s.source_type, s.source_url) : null,
    can_delete: m.role === "admin" || s.created_by === user.id,
  });
});

export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const { s, m } = await load(id, user.id);
  if (m.role !== "admin" && s.created_by !== user.id) throw new HttpError(403, "Sem permissão.");
  await sql("DELETE FROM scores WHERE id = $1", [id]);
  if (s.file_key) await deletePdf(s.file_key);
  return json({ ok: true });
});
