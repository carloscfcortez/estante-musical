import { createHash, randomUUID } from "node:crypto";
import type { Sql } from "./db-types";
import { guessFromFileName, parseWorkLabel, readPdf, type PdfInfo } from "./extract";
import { instrumentSearchText, parseInstrument } from "./instruments";
import { buildSource, defaultFetcher, type Fetcher, type RemoteDoc } from "./sources";

export type SourceKind = "upload" | "website" | "gdrive";
export type SourceRow = {
  id: number; orchestra_id: string; kind: SourceKind; name: string; location: string;
  category: string; created_by: string | null; last_sync: string | Date | null; last_report: unknown;
  auto_sync_hours: number; crawl_depth: number; next_sync_at: string | Date | null; sync_lock_until: string | Date | null;
  collection_id: string | null;
};

/**
 * Quais PDFs baixar para extrair texto numa sincronização:
 * - "reference": só grade/cifra/voz (têm letra) e arquivos sem instrumento reconhecido. Padrão.
 * - "all": todos (lento: a fonte de exemplo tem ~7.700 PDFs).
 * - "none": só metadados (nome, pasta, instrumento).
 */
export type TextMode = "reference" | "all" | "none";

export type SyncReport = { added: number; unchanged: number; removed: number; errors: string[]; finishedAt: string };

export const SYNC_HOURS_OPTIONS = [0, 6, 12, 24, 72, 168] as const;

export async function addSource(sql: Sql, s: {
  orchestraId: string; kind: SourceKind; name: string; location: string; category?: string; createdBy?: string;
  autoSyncHours?: number; crawlDepth?: number; collectionId?: string | null;
}): Promise<number> {
  const [r] = await sql<{ id: number }>(
    `INSERT INTO sources(orchestra_id, kind, name, location, category, created_by, auto_sync_hours, crawl_depth, collection_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [s.orchestraId, s.kind, s.name, s.location, s.category ?? "worship", s.createdBy ?? null,
     clampHours(s.autoSyncHours ?? 24), clampDepth(s.crawlDepth ?? 0), s.collectionId ?? null],
  );
  return r.id;
}

const clampHours = (h: number) => Math.min(Math.max(Math.round(h) || 0, 0), 24 * 30);
const clampDepth = (d: number) => Math.min(Math.max(Math.round(d) || 0, 0), 3);

/** Muda nome, frequência ou profundidade. Mudar a frequência reagenda a próxima execução. */
export async function updateSource(sql: Sql, id: number, u: { name?: string; autoSyncHours?: number; crawlDepth?: number; category?: string; collectionId?: string | null }) {
  // collectionId: undefined = não muda; null = tira a coleção
  if (u.collectionId !== undefined) await sql("UPDATE sources SET collection_id = $2 WHERE id = $1", [id, u.collectionId]);
  await sql(
    `UPDATE sources SET
       name = coalesce($2, name),
       category = coalesce($3, category),
       crawl_depth = coalesce($4, crawl_depth),
       auto_sync_hours = coalesce($5, auto_sync_hours),
       next_sync_at = CASE WHEN $5::int IS NULL THEN next_sync_at
                           WHEN $5::int = 0 THEN NULL
                           ELSE coalesce(last_sync, now()) + make_interval(hours => $5::int) END
     WHERE id = $1`,
    [id, u.name?.trim() || null, u.category ?? null,
     u.crawlDepth == null ? null : clampDepth(u.crawlDepth),
     u.autoSyncHours == null ? null : clampHours(u.autoSyncHours)],
  );
}

/**
 * Trava a fonte para uma sincronização (evita duas ao mesmo tempo, mesmo com vários servidores).
 * Devolve false se outra sincronização já está rodando.
 */
export async function claimSource(sql: Sql, id: number): Promise<boolean> {
  const r = await sql(
    `UPDATE sources SET sync_lock_until = now() + interval '2 hours'
     WHERE id = $1 AND (sync_lock_until IS NULL OR sync_lock_until < now()) RETURNING id`, [id]);
  return r.length > 0;
}

export async function releaseSource(sql: Sql, id: number): Promise<void> {
  await sql("UPDATE sources SET sync_lock_until = NULL WHERE id = $1", [id]);
}

/** Pega (e trava) as fontes com reindexação vencida. */
export async function claimDueSources(sql: Sql, limit = 3): Promise<number[]> {
  const rows = await sql<{ id: number }>(
    `UPDATE sources SET sync_lock_until = now() + interval '2 hours'
     WHERE id IN (
       SELECT id FROM sources
       WHERE kind <> 'upload' AND auto_sync_hours > 0
         AND coalesce(next_sync_at, '-infinity') <= now()
         AND (sync_lock_until IS NULL OR sync_lock_until < now())
       ORDER BY next_sync_at NULLS FIRST
       LIMIT $1
       FOR UPDATE SKIP LOCKED)
     RETURNING id`, [limit]);
  return rows.map((r) => r.id);
}

/**
 * Auto indexador: reindexa todas as fontes vencidas, uma de cada vez.
 * Chamado pelo agendador (instrumentation.ts) e pela rota /api/cron/sync.
 */
export async function runDueSyncs(
  sql: Sql,
  opts: { fetcher?: Fetcher; limit?: number; onStart?: (id: number) => void; onDone?: (id: number, r: SyncReport | Error) => void } = {},
): Promise<{ id: number; report?: SyncReport; error?: string }[]> {
  const out: { id: number; report?: SyncReport; error?: string }[] = [];
  for (const id of await claimDueSources(sql, opts.limit)) {
    opts.onStart?.(id);
    try {
      const report = await syncSource(sql, id, { fetcher: opts.fetcher });
      out.push({ id, report });
      opts.onDone?.(id, report);
    } catch (e) {
      // tenta de novo em 1 hora
      await sql("UPDATE sources SET next_sync_at = now() + interval '1 hour' WHERE id = $1", [id]);
      out.push({ id, error: (e as Error).message });
      opts.onDone?.(id, e as Error);
    } finally {
      await releaseSource(sql, id);
    }
  }
  return out;
}

export function listSources(sql: Sql, orchestraId: string) {
  return sql<SourceRow & { score_count: number }>(
    `SELECT s.*, (SELECT count(*)::int FROM scores c WHERE c.source_id = s.id) AS score_count
     FROM sources s WHERE orchestra_id = $1 ORDER BY name`, [orchestraId]);
}

export async function getSource(sql: Sql, id: number): Promise<SourceRow | undefined> {
  if (!Number.isInteger(id)) return undefined;
  return (await sql<SourceRow>("SELECT * FROM sources WHERE id = $1", [id]))[0];
}

/** Remove a fonte e (via ON DELETE CASCADE) as partituras indexadas por ela. */
export async function deleteSource(sql: Sql, id: number): Promise<void> {
  await sql("DELETE FROM sources WHERE id = $1", [id]);
}

const REFERENCE_KEYS = new Set(["full-score", "chords", "vocals"]);

async function pool<T>(items: T[], size: number, fn: (t: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (i < items.length) await fn(items[i++]);
  }));
}

const COLS = [
  "id", "orchestra_id", "title", "composer", "category", "instrument", "tags", "source_type", "source_url",
  "file_name", "text_content", "created_by", "created_at", "source_id", "external_id", "work_title",
  "alt_title", "hymn_number", "instrument_key", "instrument_terms", "part", "view_url", "content_hash",
] as const;
type Row = Record<(typeof COLS)[number], unknown>;

async function insertRows(sql: Sql, rows: Row[]) {
  for (let i = 0; i < rows.length; i += 200) {
    const batch = rows.slice(i, i + 200);
    const params: unknown[] = [];
    const values = batch.map((r) => `(${COLS.map((c) => { params.push(r[c]); return `$${params.length}`; }).join(",")})`);
    await sql(`INSERT INTO scores (${COLS.join(",")}) VALUES ${values.join(",")}
               ON CONFLICT (source_id, external_id) DO NOTHING`, params);
  }
}

export async function syncSource(
  sql: Sql,
  sourceId: number,
  opts: { fetcher?: Fetcher; userId?: string; textMode?: TextMode; concurrency?: number; onProgress?: (done: number, total: number) => void } = {},
): Promise<SyncReport> {
  const src = await getSource(sql, sourceId);
  if (!src) throw new Error(`Fonte ${sourceId} não encontrada`);
  const textMode = opts.textMode ?? "reference";
  const report: SyncReport = { added: 0, unchanged: 0, removed: 0, errors: [], finishedAt: "" };

  const existing = new Map(
    (await sql<{ id: string; external_id: string }>("SELECT id, external_id FROM scores WHERE source_id = $1", [sourceId]))
      .map((r) => [r.external_id, r.id]),
  );

  // 1) Lista tudo primeiro. Se a listagem falhar, não remove nada.
  const docs: RemoteDoc[] = [];
  let listedAll = true;
  try {
    const source = buildSource(src.kind, src.location, opts.fetcher ?? defaultFetcher, { depth: src.crawl_depth });
    for await (const d of source.listDocs()) docs.push(d);
    if (source.problems.length) {
      // algo não abriu (pasta privada, página fora do ar): indexa o resto, mas não remove nada
      listedAll = false;
      report.errors.push(...source.problems);
    }
  } catch (e) {
    listedAll = false;
    report.errors.push(`listagem: ${(e as Error).message}`);
  }

  const seen = new Set<string>();
  const todo: RemoteDoc[] = [];
  for (const d of docs) {
    if (seen.has(d.externalId)) continue;
    seen.add(d.externalId);
    if (existing.has(d.externalId)) report.unchanged++;
    else todo.push(d);
  }

  // 2) Metadados de cada PDF novo; baixa só os que precisam de texto.
  const rows: Row[] = [];
  let done = 0;
  await pool(todo, opts.concurrency ?? 4, async (d) => {
    try {
      const work = d.workLabel ? parseWorkLabel(d.workLabel) : undefined;
      const instrumentGuess = parseInstrument(d.fileName.replace(/^\d{1,4}\s*-\s*/, ""));
      const needText = textMode === "all" || (textMode === "reference" && (!instrumentGuess || REFERENCE_KEYS.has(instrumentGuess.key)));
      let pdf: PdfInfo | undefined;
      let hash: string | null = null;
      if (needText) {
        const bytes = await d.fetch();
        hash = createHash("sha256").update(bytes).digest("hex");
        pdf = await readPdf(bytes);
      }
      const g = guessFromFileName(d.fileName, pdf);
      const inst = g.instrument ?? instrumentGuess ?? undefined;
      const title = work?.title || g.title;
      rows.push({
        id: randomUUID(),
        orchestra_id: src.orchestra_id,
        title,
        composer: g.composer ?? null,
        category: src.category,
        instrument: inst?.label ?? null,
        tags: [src.name, work?.altTitle].filter(Boolean).join(", "),
        source_type: d.externalId.startsWith("gdrive:") ? "drive" : "site",
        source_url: d.viewUrl ?? null,
        file_name: d.fileName,
        text_content: pdf?.text ?? "",
        created_by: opts.userId ?? src.created_by,
        created_at: new Date().toISOString(),
        source_id: sourceId,
        external_id: d.externalId,
        work_title: title,
        alt_title: work?.altTitle ?? null,
        hymn_number: work?.number ?? g.number ?? null,
        instrument_key: inst?.key ?? null,
        instrument_terms: instrumentSearchText(inst?.key),
        part: inst?.part || null,
        view_url: d.viewUrl ?? null,
        content_hash: hash,
      });
    } catch (e) {
      report.errors.push(`${d.workLabel ? d.workLabel + " / " : ""}${d.fileName}: ${(e as Error).message}`);
    }
    opts.onProgress?.(++done, todo.length);
  });

  await insertRows(sql, rows);
  report.added = rows.length;

  if (listedAll) {
    const gone = [...existing].filter(([ext]) => !seen.has(ext)).map(([, id]) => id);
    if (gone.length) await sql("DELETE FROM scores WHERE id = ANY($1::text[])", [gone]);
    report.removed = gone.length;
  }
  report.finishedAt = new Date().toISOString();
  await sql(
    `UPDATE sources SET last_sync = $1, last_report = $2,
       next_sync_at = CASE WHEN auto_sync_hours > 0 THEN $1::timestamptz + make_interval(hours => auto_sync_hours) END
     WHERE id = $3`,
    [report.finishedAt, JSON.stringify({ ...report, errors: report.errors.slice(0, 50) }), sourceId]);
  if (src.collection_id) await linkSourceCollection(sql, sourceId);
  return report;
}

/** Coloca na coleção da fonte (sources.collection_id) todas as partituras indexadas por ela. Devolve quantas entraram. */
export async function linkSourceCollection(sql: Sql, sourceId: number): Promise<number> {
  const r = await sql(
    `INSERT INTO collection_scores (collection_id, score_id)
     SELECT c.id, s.id FROM sources src
     JOIN collections c ON c.id = src.collection_id AND c.orchestra_id = src.orchestra_id
     JOIN scores s ON s.source_id = src.id
     WHERE src.id = $1
     ON CONFLICT DO NOTHING RETURNING score_id`, [sourceId]);
  return r.length;
}

/**
 * Chamado pelo app depois de salvar um upload no Firebase Storage.
 * Extrai texto e preenche instrumento/compositor/número só onde o usuário deixou vazio.
 */
export async function indexUploadedPdf(sql: Sql, scoreId: string, pdfBytes: Uint8Array): Promise<void> {
  const [row] = await sql<{ title: string; composer: string | null; instrument: string | null; file_name: string | null }>(
    "SELECT title, composer, instrument, file_name FROM scores WHERE id = $1", [scoreId]);
  if (!row) throw new Error(`Partitura ${scoreId} não encontrada`);
  const bytes = new Uint8Array(pdfBytes);
  const pdf = await readPdf(bytes);
  const g = guessFromFileName(row.file_name || row.title || "arquivo.pdf", pdf);
  // instrumento digitado pelo usuário tem prioridade sobre o detectado
  const inst = (row.instrument && parseInstrument(row.instrument)) || g.instrument;
  await sql(`
    UPDATE scores SET
      text_content = $1, content_hash = $2,
      composer = coalesce(nullif(composer, ''), $3),
      instrument = coalesce(nullif(instrument, ''), $4),
      instrument_key = $5, instrument_terms = $6, part = $7,
      work_title = coalesce(work_title, title),
      hymn_number = coalesce(hymn_number, $8)
    WHERE id = $9`, [
    pdf.text, createHash("sha256").update(bytes).digest("hex"),
    g.composer ?? null, inst?.label ?? null,
    inst?.key ?? null, instrumentSearchText(inst?.key), inst?.part || null,
    g.number ?? null, scoreId,
  ]);
}

/**
 * Text scores (lyrics/chords typed or pasted in the editor): indexes the plain text and keeps
 * instrument_key/work_title consistent, like an uploaded PDF.
 */
export async function indexTextScore(sql: Sql, scoreId: string, text: string): Promise<void> {
  const [row] = await sql<{ instrument: string | null }>("SELECT instrument FROM scores WHERE id = $1", [scoreId]);
  if (!row) throw new Error(`Partitura ${scoreId} não encontrada`);
  const inst = row.instrument ? parseInstrument(row.instrument) : null;
  await sql(`
    UPDATE scores SET
      text_content = $1, content_hash = $2,
      instrument_key = $3, instrument_terms = $4, part = $5,
      work_title = coalesce(work_title, title)
    WHERE id = $6`, [
    text, createHash("sha256").update(text).digest("hex"),
    inst?.key ?? null, instrumentSearchText(inst?.key), inst?.part || null, scoreId,
  ]);
}

/** Mantém instrument_key coerente quando o usuário edita título/instrumento de uma partitura. */
export async function refreshInstrument(sql: Sql, scoreId: string): Promise<void> {
  const [row] = await sql<{ instrument: string | null }>("SELECT instrument FROM scores WHERE id = $1", [scoreId]);
  const inst = row?.instrument ? parseInstrument(row.instrument) : null;
  await sql("UPDATE scores SET instrument_key = $1, instrument_terms = $2, part = $3, work_title = title WHERE id = $4",
    [inst?.key ?? null, instrumentSearchText(inst?.key), inst?.part || null, scoreId]);
}
