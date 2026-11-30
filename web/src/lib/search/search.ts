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
  /** O usuário logado marcou como favorita. */
  favorite: boolean;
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
  /** Alguma parte da obra é favorita do usuário. */
  favorite: boolean;
  parts: Score[];
};

export type SearchParams = {
  orchestraId: string;
  q?: string;
  /** users.instrument, ex.: "trumpet" ou "violin:2" */
  userInstrument?: string | null;
  category?: string;
  /** source_type do app ('pdf'|'site'|'drive') */
  source?: string;
  sourceId?: number;
  /** filtra um instrumento (chave de INSTRUMENTS) */
  instrumentKey?: string;
  /** usuário logado (marca favoritas) */
  userId?: string;
  /** só as partituras favoritas do usuário (exige userId) */
  favoritesOnly?: boolean;
  /** só as partituras de uma coleção (o acesso é conferido na rota) */
  collectionId?: string;
  /** paginação por obra */
  limit?: number;
  offset?: number;
};

export type Facets = { instruments: { key: string; count: number }[]; sources: { source_type: string; count: number }[] };
export type SearchResult = { total: number; works: Work[]; facets: Facets; fuzzy: boolean };

const STOPWORDS = new Set(["de", "da", "do", "das", "dos", "e", "o", "a", "os", "as", "em", "no", "na", "nos", "nas", "para", "por", "com", "the", "of", "and"]);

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

type Row = Omit<Score, "recommended" | "snippet" | "favorite"> & { rank: number; ord: number };

/** Chave da obra, calculada no banco: mesmo hino da mesma fonte, ou mesmo título normalizado. */
const WORK_KEY = `CASE WHEN s.hymn_number IS NOT NULL THEN coalesce(s.source_id::text, 'up') || '#' || s.hymn_number
  ELSE coalesce(s.source_id::text, 'up') || ':' || trim(regexp_replace(coalesce(search_norm(coalesce(s.work_title, s.title)), ''), '[^a-z0-9]+', ' ', 'g')) END`;

const partMatches = (part: string | null, want: string) => !!part && part.split(",").includes(want);

/**
 * Busca agrupada por obra, paginada no banco (agrupa por obra no SQL e só traz as partes da página).
 * Dentro de cada obra, a parte do instrumento do usuário vem primeiro.
 */
export async function searchWorks(sql: Sql, p: SearchParams): Promise<SearchResult> {
  const params: unknown[] = [p.orchestraId];
  const where = ["s.orchestra_id = $1"];
  const add = (cond: string, v: unknown) => { params.push(v); where.push(cond.replace("?", `$${params.length}`)); };
  if (p.category) add("s.category = ?", p.category);
  if (p.source) add("s.source_type = ?", p.source);
  if (p.sourceId) add("s.source_id = ?", p.sourceId);
  if (p.instrumentKey) add("s.instrument_key = ?", p.instrumentKey);
  if (p.collectionId) add("s.id IN (SELECT score_id FROM collection_scores WHERE collection_id = ?)", p.collectionId);
  if (p.favoritesOnly && p.userId) add("s.id IN (SELECT score_id FROM score_favorites WHERE user_id = ?)", p.userId);
  const filters = where.join(" AND ");
  const limit = Math.min(Math.max(Math.floor(p.limit ?? 20), 1), 100);
  const offset = Math.max(Math.floor(p.offset ?? 0), 0);
  const q = (p.q ?? "").trim();

  /** Roda a busca com uma condição de match e uma expressão de relevância; `$X` vira o parâmetro extra. */
  const run = async (cond: string, rank: string, extra?: unknown) => {
    const ps = extra === undefined ? [...params] : [...params, extra];
    const x = `$${ps.length}`;
    const cte = `WITH m AS (
        SELECT ${COLS}, ${rank.replaceAll("$X", x)} AS rank, ${WORK_KEY} AS work_key
        FROM scores s WHERE ${filters} ${cond.replaceAll("$X", x)}),
      w AS (SELECT work_key, max(rank) AS best, min(hymn_number) AS hn, min(lower(coalesce(work_title, title))) AS t
            FROM m GROUP BY work_key)`;
    const order = q ? "best DESC, hn NULLS LAST, t, work_key" : "hn NULLS LAST, t, work_key";
    const [rows, [agg]] = await Promise.all([
      sql<Row>(`${cte},
        pg AS (SELECT work_key, row_number() OVER (ORDER BY ${order}) AS ord FROM w ORDER BY ${order} LIMIT ${limit} OFFSET ${offset})
        SELECT m.*, pg.ord FROM m JOIN pg USING (work_key) ORDER BY pg.ord`, ps),
      sql<{ total: number; instruments: Facets["instruments"]; sources: Facets["sources"] }>(`${cte}
        SELECT (SELECT count(*)::int FROM w) AS total,
          coalesce((SELECT json_agg(json_build_object('key', k, 'count', n) ORDER BY n DESC)
                    FROM (SELECT instrument_key AS k, count(*)::int AS n FROM m WHERE instrument_key IS NOT NULL GROUP BY 1) f), '[]') AS instruments,
          coalesce((SELECT json_agg(json_build_object('source_type', k, 'count', n) ORDER BY n DESC)
                    FROM (SELECT source_type AS k, count(*)::int AS n FROM m WHERE source_type IS NOT NULL GROUP BY 1) f), '[]') AS sources`, ps),
    ]);
    return { rows, total: agg.total, facets: { instruments: agg.instruments, sources: agg.sources } };
  };

  let res: Awaited<ReturnType<typeof run>> | null = null;
  let fuzzy = false;
  let tsq: string | null = null;

  if (!q) {
    res = await run("", "0");
  } else {
    if (/^\d{1,4}$/.test(q)) res = await run("AND s.hymn_number = $X", "1", parseInt(q, 10)); // número do hino
    if (!res?.total) {
      tsq = toTsQuery(q);
      if (tsq) {
        res = await run("AND s.search_vector @@ to_tsquery('simple', $X)",
          "ts_rank_cd('{0.1, 0.4, 0.6, 1.0}', s.search_vector, to_tsquery('simple', $X))", tsq);
      }
      if (!res?.total && words(q).length) {
        // erro de digitação: similaridade de trigramas no título ("chuva de grassa")
        const title = "search_norm(coalesce(s.work_title, s.title))";
        res = await run(`AND word_similarity($X, ${title}) >= 0.35`, `word_similarity($X, ${title})`, words(q).join(" "));
        fuzzy = res.total > 0;
        tsq = null;
      }
    }
  }
  res ??= { rows: [], total: 0, facets: { instruments: [], sources: [] } };

  const me = parseUserInstrument(p.userInstrument);
  const groups = new Map<string, { parts: Score[] }>();
  for (const r of res.rows) {
    const { rank: _rank, ord: _ord, ...rest } = r;
    const g = groups.get(r.work_key) ?? { parts: [] };
    g.parts.push({ ...rest, recommended: !!me && r.instrument_key === me.key, favorite: false, snippet: "" });
    groups.set(r.work_key, g);
  }
  const page = [...groups.values()];

  if (p.userId && page.length) {
    const ids = page.flatMap((g) => g.parts.map((x) => x.id));
    const favs = await sql<{ score_id: string }>(
      "SELECT score_id FROM score_favorites WHERE user_id = $1 AND score_id = ANY($2::text[])", [p.userId, ids]);
    const set = new Set(favs.map((f) => f.score_id));
    for (const g of page) for (const s of g.parts) s.favorite = set.has(s.id);
  }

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
      favorite: parts.some((x) => x.favorite),
      parts,
    };
  });

  return { total: res.total, works, facets: res.facets, fuzzy };
}

/**
 * Lista plana (contrato combinado com o app): primeiro as partes do instrumento do usuário
 * (recommended = true) de todas as obras, na ordem de relevância; depois as demais partes.
 */
export async function searchScores(sql: Sql, p: SearchParams): Promise<Score[]> {
  const all = (await searchWorks(sql, p)).works.flatMap((w) => w.parts);
  return [...all.filter((s) => s.recommended), ...all.filter((s) => !s.recommended)];
}
