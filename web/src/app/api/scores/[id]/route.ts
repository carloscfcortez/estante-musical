import { route, json, requireMember, HttpError } from "@/lib/api";
import { one, sql, type Score } from "@/lib/db";
import { embedUrl } from "@/lib/sources";
import { can } from "@/lib/roles";
import { deleteFile } from "@/lib/storage";
import { afterTextChange } from "@/lib/indexing";
import { MAX_RICH_TEXT_LENGTH, richTextToPlain, sanitizeRichText } from "@/lib/richText";
import { refreshInstrument } from "@/lib/search";
import { instrumentSearchText, parseInstrument } from "@/lib/search/instruments";

type Ctx = { params: Promise<{ id: string }> };

// Edita quem pode gerenciar partituras ou quem enviou a partitura.
const canEdit = (role: string, createdBy: string | null, userId: string) => can(role, "manageScores") || createdBy === userId;

async function load(id: string, userId: string) {
  const s = await one<Score & { created_by: string; hymn_number: number | null; source_id: number | null;
    page_keys: string[] | null; content_html: string | null }>(
    `SELECT id, orchestra_id, title, composer, category, instrument, instrument_key, part, tags, source_type, source_url, file_key, file_name, created_by, created_at,
            hymn_number, source_id, page_keys, content_html
     FROM scores WHERE id = $1`,
    [id]
  );
  if (!s) throw new HttpError(404, "scoreNotFound");
  const m = await requireMember(s.orchestra_id, userId);
  return { s, m };
}

export const GET = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const { s, m } = await load(id, user.id);
  const { file_key: _k, page_keys, content_html, ...rest } = s;
  // guarda como "aberta recentemente" (falha aqui não impede abrir a partitura)
  await sql(
    `INSERT INTO score_views (user_id, score_id) VALUES ($1, $2)
     ON CONFLICT (user_id, score_id) DO UPDATE SET viewed_at = now()`, [user.id, id]
  ).catch((e) => console.error("[score_views]", e));
  return json({
    ...rest,
    embed_url: s.source_url ? embedUrl(s.source_type, s.source_url) : null,
    page_count: page_keys?.length ?? (s.file_key ? 1 : 0),
    // sanitizado ao salvar e de novo ao ler (dados antigos ou gravados por fora da API)
    content_html: s.source_type === "text" ? sanitizeRichText(content_html ?? "") : null,
    can_delete: can(m.role, "manageScores"),
    favorite: !!(await one("SELECT 1 FROM score_favorites WHERE user_id = $1 AND score_id = $2", [user.id, id])),
    can_edit: canEdit(m.role, s.created_by, user.id),
    // coleções (que o usuário vê) em que a partitura está
    collection_ids: (await sql<{ collection_id: string }>(
      `SELECT cs.collection_id FROM collection_scores cs JOIN collections c ON c.id = cs.collection_id
       WHERE cs.score_id = $1 AND (c.owner_id IS NULL OR c.owner_id = $2)`, [id, user.id])).map((r) => r.collection_id),
  });
});

export const DELETE = route<Ctx>(async (_req, { params }, user) => {
  const { id } = await params;
  const { s, m } = await load(id, user.id);
  if (!can(m.role, "manageScores")) throw new HttpError(403, "forbiddenDeleteScores");
  await sql("DELETE FROM scores WHERE id = $1", [id]);
  if (s.file_key) await deleteFile(s.file_key); // imagens: apaga a pasta com todas as páginas
  return json({ ok: true });
});

// Edita as informações: { title, composer, category, instrument, tags, hymn_number, source_url, content }.
// content (HTML do editor) só em partituras de texto.
export const PATCH = route<Ctx>(async (req, { params }, user) => {
  const { id } = await params;
  const { s, m } = await load(id, user.id);
  if (!canEdit(m.role, s.created_by, user.id)) throw new HttpError(403, "forbiddenEditScore");
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const text = (v: unknown) => (v === undefined ? undefined : String(v ?? "").trim() || null);
  const set: Record<string, unknown> = {};
  if (b.title !== undefined) {
    const title = text(b.title);
    if (!title) throw new HttpError(400, "titleRequired");
    set.title = title;
  }
  if (b.composer !== undefined) set.composer = text(b.composer);
  if (b.tags !== undefined) set.tags = text(b.tags);
  if (b.instrument !== undefined) set.instrument = text(b.instrument);
  if (b.category !== undefined) {
    if (b.category !== "worship" && b.category !== "orchestra") throw new HttpError(400, "categoryInvalid");
    set.category = b.category;
  }
  if (b.hymn_number !== undefined) {
    const raw = text(b.hymn_number);
    const n = raw === null ? null : Number(raw);
    if (n !== null && (!Number.isInteger(n) || n < 0 || n > 100000)) throw new HttpError(400, "hymnNumberInvalid");
    set.hymn_number = n;
  }
  // o link só muda em partituras de site/Drive cadastradas à mão (não nas que vêm de uma fonte sincronizada)
  if (b.source_url !== undefined && (s.source_type === "site" || s.source_type === "drive") && !s.source_id) {
    const url = text(b.source_url);
    if (!url || !/^https?:\/\//i.test(url)) throw new HttpError(400, "linkInvalid");
    set.source_url = url;
  }
  let plain: string | null = null;
  if (b.content !== undefined && s.source_type === "text") {
    const raw = String(b.content ?? "");
    if (raw.length > MAX_RICH_TEXT_LENGTH) throw new HttpError(400, "textTooLong");
    const html = sanitizeRichText(raw);
    plain = richTextToPlain(html);
    if (!plain) throw new HttpError(400, "textRequired");
    set.content_html = html;
  }
  const keys = Object.keys(set);
  if (keys.length) {
    await sql(`UPDATE scores SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")} WHERE id = $1`, [id, ...keys.map((k) => set[k])]);
    if ("title" in set) await refreshInstrument(id); // também recalcula o agrupamento por obra
    else if ("instrument" in set) {
      const inst = set.instrument ? parseInstrument(String(set.instrument)) : null;
      await sql("UPDATE scores SET instrument_key = $1, instrument_terms = $2, part = $3 WHERE id = $4",
        [inst?.key ?? null, instrumentSearchText(inst?.key), inst?.part || null, id]);
    }
    if (plain !== null) await afterTextChange(id, plain);
  }
  return json({ ok: true });
});
