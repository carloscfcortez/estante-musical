/**
 * Ponto de entrada usado pelo app. As funções "core" recebem `sql` para facilitar testes;
 * aqui ficam ligadas à conexão do app (src/lib/db.ts, Neon/Postgres).
 */
import { sql as appSql } from "@/lib/db";
import type { Sql } from "./db-types";
import { ensureSearchSchema } from "./schema";
import * as idx from "./indexer";
import * as s from "./search";

const sql = appSql as unknown as Sql;
let ready: Promise<void> | null = null;
/** Garante colunas/índices da busca uma vez por processo. */
export function searchReady(): Promise<void> {
  return (ready ??= ensureSearchSchema(sql).catch((e) => { ready = null; throw e; }));
}
const withDb = async () => { await searchReady(); return sql; };

export { INSTRUMENTS, parseInstrument, parseUserInstrument, instrumentLabel } from "./instruments";
export type { Instrument } from "./instruments";
export type { Score, Work, SearchParams, SearchResult } from "./search";
export type { SourceKind, SourceRow, SyncReport, TextMode } from "./indexer";

/** Depois do upload: `await indexUploadedPdf(scoreId, buffer)` */
export const indexUploadedPdf = async (scoreId: string, pdf: Buffer | Uint8Array) => idx.indexUploadedPdf(await withDb(), scoreId, pdf);
/** Partitura de texto (letra/cifra): indexa o texto puro. */
export const indexTextScore = async (scoreId: string, text: string) => idx.indexTextScore(await withDb(), scoreId, text);
/** Depois de editar o instrumento/título de uma partitura. */
export const refreshInstrument = async (scoreId: string) => idx.refreshInstrument(await withDb(), scoreId);
export const searchScores = async (p: s.SearchParams) => s.searchScores(await withDb(), p);
export const searchWorks = async (p: s.SearchParams) => s.searchWorks(await withDb(), p);
export const addSource = async (a: Parameters<typeof idx.addSource>[1]) => idx.addSource(await withDb(), a);
export const listSources = async (orchestraId: string) => idx.listSources(await withDb(), orchestraId);
export const getSource = async (id: number) => idx.getSource(await withDb(), id);
export const deleteSource = async (id: number) => idx.deleteSource(await withDb(), id);
export const syncSource = async (id: number, o?: Parameters<typeof idx.syncSource>[2]) => idx.syncSource(await withDb(), id, o);
export const updateSource = async (id: number, u: Parameters<typeof idx.updateSource>[2]) => idx.updateSource(await withDb(), id, u);
export const linkSourceCollection = async (id: number) => idx.linkSourceCollection(await withDb(), id);
export const claimSource = async (id: number) => idx.claimSource(await withDb(), id);
export const releaseSource = async (id: number) => idx.releaseSource(await withDb(), id);
export const runDueSyncs = async (o?: Parameters<typeof idx.runDueSyncs>[1]) => idx.runDueSyncs(await withDb(), o);
export { SYNC_HOURS_OPTIONS } from "./indexer";
