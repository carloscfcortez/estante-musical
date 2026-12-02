import type { Sql } from "./db-types";

/**
 * Estende a tabela `scores` do app e cria a estrutura da busca no Postgres (Neon).
 * Idempotente: pode rodar em todo boot. Requer as extensões unaccent e pg_trgm (o Neon tem as duas).
 *
 * Busca: tsvector com pesos (A título/hino, B compositor, C instrumento, D tags + texto do PDF),
 * dicionário 'simple' + unaccent (sem stemming, "graca" acha "Graça"), prefixo ("chuv" acha "chuvas").
 * Erros de digitação: fallback com pg_trgm no título.
 */
export const SEARCH_SCHEMA_SQL = `
BEGIN;
SELECT pg_advisory_xact_lock(7314001);

CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- unaccent não é IMMUTABLE; este wrapper permite usá-lo em índices
CREATE OR REPLACE FUNCTION search_norm(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  AS $$ SELECT lower(public.unaccent('public.unaccent'::regdictionary, $1)) $$;

CREATE TABLE IF NOT EXISTS sources (
  id           SERIAL PRIMARY KEY,
  orchestra_id TEXT NOT NULL,
  kind         TEXT NOT NULL CHECK (kind IN ('upload','website','gdrive')),
  name         TEXT NOT NULL,
  location     TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'worship',
  created_by   TEXT,
  last_sync    TIMESTAMPTZ,
  last_report  JSONB
);
CREATE INDEX IF NOT EXISTS sources_orchestra ON sources(orchestra_id);
-- auto indexador: reindexa a cada N horas (0 = só manual) e segue subpáginas até crawl_depth níveis
ALTER TABLE sources
  ADD COLUMN IF NOT EXISTS auto_sync_hours INTEGER NOT NULL DEFAULT 24,
  ADD COLUMN IF NOT EXISTS crawl_depth     INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS next_sync_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sync_lock_until TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS sources_due ON sources(next_sync_at) WHERE auto_sync_hours > 0;
-- coleção (da orquestra) em que as partituras indexadas por esta fonte entram; NULL = nenhuma
ALTER TABLE sources ADD COLUMN IF NOT EXISTS collection_id TEXT;

ALTER TABLE scores
  ADD COLUMN IF NOT EXISTS source_id        INTEGER REFERENCES sources(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS external_id      TEXT,      -- URL ou gdrive:<fileId>
  ADD COLUMN IF NOT EXISTS work_title       TEXT,      -- título da obra/hino (agrupa as partes)
  ADD COLUMN IF NOT EXISTS alt_title        TEXT,      -- ex.: título original em inglês
  ADD COLUMN IF NOT EXISTS hymn_number      INTEGER,
  ADD COLUMN IF NOT EXISTS instrument_key   TEXT,      -- chave de INSTRUMENTS
  ADD COLUMN IF NOT EXISTS instrument_terms TEXT,      -- rótulo + apelidos pt/en (só para busca)
  ADD COLUMN IF NOT EXISTS part             TEXT,      -- "1", "1,2"
  ADD COLUMN IF NOT EXISTS view_url         TEXT,
  ADD COLUMN IF NOT EXISTS content_hash     TEXT,
  ADD COLUMN IF NOT EXISTS search_vector    TSVECTOR;

CREATE OR REPLACE FUNCTION scores_search_vector() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', coalesce(search_norm(concat_ws(' ', NEW.title, NEW.work_title, NEW.alt_title,
      CASE WHEN NEW.hymn_number IS NOT NULL THEN 'hino ' || NEW.hymn_number || ' ' || lpad(NEW.hymn_number::text, 3, '0') END)), '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(search_norm(NEW.composer), '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(search_norm(concat_ws(' ', NEW.instrument, NEW.instrument_terms)), '')), 'C') ||
    setweight(to_tsvector('simple', coalesce(search_norm(concat_ws(' ', NEW.tags, left(NEW.text_content, 200000))), '')), 'D');
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS scores_search_vector_trg ON scores;
CREATE TRIGGER scores_search_vector_trg BEFORE INSERT OR UPDATE ON scores
  FOR EACH ROW EXECUTE FUNCTION scores_search_vector();

CREATE INDEX IF NOT EXISTS scores_search_gin ON scores USING gin(search_vector);
CREATE INDEX IF NOT EXISTS scores_title_trgm ON scores USING gin(search_norm(coalesce(work_title, title)) gin_trgm_ops);
CREATE UNIQUE INDEX IF NOT EXISTS scores_source_external ON scores(source_id, external_id);
CREATE INDEX IF NOT EXISTS scores_orch_instr ON scores(orchestra_id, instrument_key);
CREATE INDEX IF NOT EXISTS scores_orch_hymn ON scores(orchestra_id, hymn_number);

-- preenche linhas antigas (criadas antes da busca)
UPDATE scores SET title = title WHERE search_vector IS NULL;
COMMIT;
`;

export async function ensureSearchSchema(sql: Sql): Promise<void> {
  await sql(SEARCH_SCHEMA_SQL);
}

/** Recalcula o vetor de busca de tudo (ex.: depois de mudar apelidos de instrumentos). */
export async function rebuildSearchIndex(sql: Sql): Promise<void> {
  await sql("UPDATE scores SET title = title");
}
