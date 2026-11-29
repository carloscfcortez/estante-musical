import type { Sql } from "./db-types";
import { normalize, parseUserInstrument } from "./instruments";

export type Score = {
  id: string; orchestra_id: string; title: string; composer: string | null; category: string | null;
  instrument: string | null; tags: string | null; source_type: string | null; source_url: string | null;
  file_name: string | null; file_key?: string | null; created_by: string | null; created_at: string | Date | null;
  source_id: number | null; work_title: string | null; alt_title: string | null; hymn_number: number | null;
  instrument_key: string | null; part: string | null; view_url: string | null;
  /** É a parte do instrumento do usuário logado. */
  recommended: boolean;
  /** Trecho do texto do PDF com os termos entre [colchetes] (vazio se não houver). */
  snippet: string;
  /** Agrupa as partes da mesma obra/hino. */
  work_key: string;
};

export type Work = {
  work_key: string; title: string; alt_title: string | null; hymn_number: number | null;
  composer: string | null; category: string | null; source_id: number | null;
  /** Parte recomendada para o usuário (null se a obra não tem a parte dele). */
  recommended: Score | null;
  parts: Score[];
};

export type SearchParams = {
  orchestraId: string;
  q?: string;
  /** users.instrument, ex.: "trompete" ou "violino:2" */
  userInstrument?: string | null;
  category?: string;
  /** source_type do app ('pdf'|'site'|'drive') */
  source?: string;
  sourceId?: number;
  /** filtra um instrumento (chave de INSTRUMENTS) */
  instrumentKey?: string;
  /** paginação por obra */
  limit?: number;
  offset?: number;
};

export type Facets = { instruments: { key: string; count: number }[]; sources: { source_type: string; count: number }[] };
export type SearchResult = { total: number; works: Work[]; facets: Facets; fuzzy: boolean };

const STOPWORDS = new Set(["de", "da", "do", "das", "dos", "e", "o", "a", "os", "as", "em", "no", "na", "nos", "nas", "para", "por", "com", "the", "of", "and"]);
const CANDIDATES = 5000;

function words(q: string): string[] {
  const all = normalize(q).match(/[a-z0-9]+/g) ?? [];
  const useful = all.filter((w) => !STOPWORDS.has(w));
  return useful.length ? useful : all;
}

/** Texto livre -> tsquery segura com prefixo: "chuvas de graça" -> "chuvas:* & graca:*" */
export function toTsQuery(q: string): string | null {
  const w = words(q);
  return w.length ? w.map((x) => `${x}:*`).join(" & ") : null;
}

const COLS = `s.id, s.orchestra_id, s.title, s.composer, s.category, s.instrument, s.tags, s.source_type, s.source_url,
  s.file_name, s.created_by, s.created_at, s.source_id, s.work_title, s.alt_title, s.hymn_number,
  s.instrument_key, s.part, s.view_url`;

type Row = Omit<Score, "recommended" | "snippet" | "work_key"> & { rank: number };

function workKey(r: Row) {
  if (r.hymn_number != null) return `${r.source_id ?? "up"}#${r.hymn_number}`;
  const t = normalize(r.work_title || r.title).replace(/[^a-z0-9]+/g, " ").trim();
  return t ? `${r.source_id ?? "up"}:${t}` : r.id;
}

const partMatches = (part: string | null, want: string) => !!part && part.split(",").includes(want);

/** Busca agrupada por obra; dentro de cada obra, a parte do instrumento do usuário vem primeiro. */
export async function searchWorks(sql: Sql, p: SearchParams): Promise<SearchResult> {
  const params: unknown[] = [p.orchestraId];
  const where = ["s.orchestra_id = $1"];
  const add = (cond: string, v: unknown) => { params.push(v); where.push(cond.replace("?", `$${params.length}`)); };
  if (p.category) add("s.category = ?", p.category);
  if (p.source) add("s.source_type = ?", p.source);
  if (p.sourceId) add("s.source_id = ?", p.sourceId);
  if (p.instrumentKey) add("s.instrument_key = ?", p.instrumentKey);
  const filters = where.join(" AND ");
  const arg = (v: unknown) => { params.push(v); return `$${params.length}`; };

  const q = (p.q ?? "").trim();
  let rows: Row[] = [];
  let fuzzy = false;
  let tsq: string | null = null;

  if (!q) {
    rows = await sql<Row>(`SELECT ${COLS}, 0 AS rank FROM scores s WHERE ${filters}
      ORDER BY s.hymn_number NULLS LAST, lower(coalesce(s.work_title, s.title)) LIMIT ${CANDIDATES}`, params);
  } else {
    if (/^\d{1,4}$/.test(q)) {
      // número do hino
      rows = await sql<Row>(`SELECT ${COLS}, 1 AS rank FROM scores s WHERE ${filters} AND s.hymn_number = ${arg(parseInt(q, 10))}
        LIMIT ${CANDIDATES}`, params);
    }
    tsq = rows.length ? null : toTsQuery(q);
    if (tsq) {
      const t = arg(tsq);
      rows = await sql<Row>(`SELECT ${COLS}, ts_rank_cd('{0.1, 0.4, 0.6, 1.0}', s.search_vector, to_tsquery('simple', ${t})) AS rank
        FROM scores s WHERE ${filters} AND s.search_vector @@ to_tsquery('simple', ${t})
        ORDER BY rank DESC LIMIT ${CANDIDATES}`, params);
      if (rows.length === 0) {
        // erro de digitação: similaridade de trigramas no título ("chuva de grassa").
        // Varre só as partituras da orquestra (filtro por orchestra_id), suficiente para milhares de linhas.
        params.pop();
        const n = arg(words(q).join(" "));
        rows = await sql<Row>(`SELECT ${COLS}, word_similarity(${n}, search_norm(coalesce(s.work_title, s.title))) AS rank
          FROM scores s WHERE ${filters} AND word_similarity(${n}, search_norm(coalesce(s.work_title, s.title))) >= 0.35
          ORDER BY rank DESC LIMIT ${CANDIDATES}`, params);
        fuzzy = rows.length > 0;
        tsq = null;
      }
    }
  }

  const me = parseUserInstrument(p.userInstrument);
  const groups = new Map<string, { best: number; order: number; parts: Score[] }>();
  rows.forEach((r, i) => {
    const key = workKey(r);
    const { rank, ...rest } = r;
    const score: Score = { ...rest, recommended: !!me && r.instrument_key === me.key, snippet: "", work_key: key };
    const g = groups.get(key) ?? { best: Number(rank), order: i, parts: [] };
    g.best = Math.max(g.best, Number(rank));
    g.parts.push(score);
    groups.set(key, g);
  });

  const ordered = [...groups.values()].sort((a, b) => b.best - a.best || a.order - b.order);
  const offset = Math.max(p.offset ?? 0, 0);
  const page = ordered.slice(offset, offset + Math.min(p.limit ?? 20, 100));

  // trechos do texto do PDF só para a página atual (ts_headline é caro)
  if (tsq && page.length) {
    const ids = page.flatMap((g) => g.parts.map((x) => x.id));
    const snips = await sql<{ id: string; snippet: string }>(
      `SELECT id, ts_headline('simple', search_norm(text_content), to_tsquery('simple', $1),
         'StartSel=[, StopSel=], MaxWords=18, MinWords=8, MaxFragments=1, FragmentDelimiter=" … "') AS snippet
       FROM scores WHERE id = ANY($2::text[]) AND coalesce(text_content, '') <> ''
         AND to_tsvector('simple', search_norm(text_content)) @@ to_tsquery('simple', $1)`, [tsq, ids]);
    const byId = new Map(snips.map((s) => [s.id, s.snippet]));
    for (const g of page) for (const s of g.parts) s.snippet = byId.get(s.id) ?? "";
  }

  const works: Work[] = page.map(({ parts }) => {
    parts.sort((a, b) =>
      Number(b.recommended) - Number(a.recommended) ||
      Number(!!me?.part && partMatches(b.part, me.part)) - Number(!!me?.part && partMatches(a.part, me.part)) ||
      (a.instrument ?? "~").localeCompare(b.instrument ?? "~", "pt", { numeric: true }));
    const head = parts[0];
    return {
      work_key: head.work_key,
      title: head.work_title || head.title,
      alt_title: head.alt_title,
      hymn_number: head.hymn_number,
      composer: parts.find((x) => x.composer)?.composer ?? null,
      category: head.category,
      source_id: head.source_id,
      recommended: head.recommended ? head : null,
      parts,
    };
  });

  return { total: ordered.length, works, facets: facets(rows), fuzzy };
}

function facets(rows: Row[]): Facets {
  const count = (vals: (string | null)[]) => {
    const m = new Map<string, number>();
    for (const v of vals) if (v) m.set(v, (m.get(v) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]);
  };
  return {
    instruments: count(rows.map((r) => r.instrument_key)).map(([key, n]) => ({ key, count: n })),
    sources: count(rows.map((r) => r.source_type)).map(([source_type, n]) => ({ source_type, count: n })),
  };
}

/**
 * Lista plana (contrato combinado com o app): primeiro as partes do instrumento do usuário
 * (recommended = true) de todas as obras, na ordem de relevância; depois as demais partes.
 */
export async function searchScores(sql: Sql, p: SearchParams): Promise<Score[]> {
  const all = (await searchWorks(sql, p)).works.flatMap((w) => w.parts);
  return [...all.filter((s) => s.recommended), ...all.filter((s) => !s.recommended)];
}
