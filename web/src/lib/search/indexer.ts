import { createHash, randomUUID } from "node:crypto";
import type { Sql } from "./db-types";
import { guessFromFileName, parseWorkLabel, readPdf, type PdfInfo } from "./extract";
import { instrumentSearchText, parseInstrument } from "./instruments";
import { buildSource, defaultFetcher, type Fetcher, type RemoteDoc } from "./sources";

export type SourceKind = "upload" | "website" | "gdrive";
export type SourceRow = {
  id: number; orchestra_id: string; kind: SourceKind; name: string; location: string;
  category: string; created_by: string | null; last_sync: string | Date | null; last_report: unknown;
};

/**
 * Quais PDFs baixar para extrair texto numa sincronização:
 * - "reference": só grade/cifra/voz (têm letra) e arquivos sem instrumento reconhecido. Padrão.
 * - "all": todos (lento: a fonte de exemplo tem ~7.700 PDFs).
 * - "none": só metadados (nome, pasta, instrumento).
 */
export type TextMode = "reference" | "all" | "none";

export type SyncReport = { added: number; unchanged: number; removed: number; errors: string[]; finishedAt: string };

export async function addSource(sql: Sql, s: { orchestraId: string; kind: SourceKind; name: string; location: string; category?: string; createdBy?: string }): Promise<number> {
  const [r] = await sql<{ id: number }>(
    "INSERT INTO sources(orchestra_id, kind, name, location, category, created_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
    [s.orchestraId, s.kind, s.name, s.location, s.category ?? "louvor", s.createdBy ?? null],
  );
  return r.id;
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

const REFERENCE_KEYS = new Set(["grade", "cifra", "voz"]);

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
    for await (const d of buildSource(src.kind, src.location, opts.fetcher ?? defaultFetcher).listDocs()) docs.push(d);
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
  await sql("UPDATE sources SET last_sync = $1, last_report = $2 WHERE id = $3",
    [report.finishedAt, JSON.stringify({ ...report, errors: report.errors.slice(0, 50) }), sourceId]);
  return report;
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

/** Mantém instrument_key coerente quando o usuário edita título/instrumento de uma partitura. */
export async function refreshInstrument(sql: Sql, scoreId: string): Promise<void> {
  const [row] = await sql<{ instrument: string | null }>("SELECT instrument FROM scores WHERE id = $1", [scoreId]);
  const inst = row?.instrument ? parseInstrument(row.instrument) : null;
  await sql("UPDATE scores SET instrument_key = $1, instrument_terms = $2, part = $3, work_title = title WHERE id = $4",
    [inst?.key ?? null, instrumentSearchText(inst?.key), inst?.part || null, scoreId]);
}
