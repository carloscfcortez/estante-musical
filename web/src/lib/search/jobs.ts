import { claimSource, releaseSource, runDueSyncs, syncSource, type SyncReport } from "./index";

/**
 * Sincronizações em segundo plano + auto indexador.
 *
 * - startSync(): "Indexar agora" (botão / ao cadastrar a fonte).
 * - startScheduler(): a cada 10 min procura fontes vencidas (auto_sync_hours) e reindexa.
 *   Ligado por src/instrumentation.ts quando o app roda como servidor Node (next start / next dev).
 * - Em hospedagem serverless (Vercel), use a rota /api/cron/sync com um cron externo.
 *
 * A trava fica no banco (sources.sync_lock_until), então dois servidores não sincronizam a mesma fonte.
 */
export type Job = { running: boolean; done: number; total: number; startedAt: string; auto?: boolean; report?: SyncReport; error?: string };
const g = globalThis as unknown as { __syncJobs?: Map<number, Job>; __scheduler?: NodeJS.Timeout; __tickRunning?: boolean };
const jobs = (g.__syncJobs ??= new Map());

export function syncStatus(sourceId: number): Job | undefined {
  return jobs.get(sourceId);
}

export async function startSync(sourceId: number, userId?: string): Promise<Job> {
  const cur = jobs.get(sourceId);
  if (cur?.running) return cur;
  if (!(await claimSource(sourceId))) {
    return { running: true, done: 0, total: 0, startedAt: new Date().toISOString(), error: "Já existe uma sincronização desta fonte em andamento." };
  }
  const job: Job = { running: true, done: 0, total: 0, startedAt: new Date().toISOString() };
  jobs.set(sourceId, job);
  syncSource(sourceId, { userId, onProgress: (d, t) => { job.done = d; job.total = t; } })
    .then((r) => { job.report = r; })
    .catch((e) => { job.error = (e as Error).message; })
    .finally(() => { job.running = false; releaseSource(sourceId).catch(() => {}); });
  return job;
}

/** Uma passada do auto indexador. Devolve o que foi sincronizado. */
export async function runScheduledSyncs(limit = 3) {
  if (g.__tickRunning) return [];
  g.__tickRunning = true;
  try {
    return await runDueSyncs({
      limit,
      onStart: (id) => jobs.set(id, { running: true, done: 0, total: 0, startedAt: new Date().toISOString(), auto: true }),
      onDone: (id, r) => {
        const job = jobs.get(id);
        if (!job) return;
        job.running = false;
        if (r instanceof Error) job.error = r.message; else job.report = r;
      },
    });
  } finally {
    g.__tickRunning = false;
  }
}

export function startScheduler(everyMinutes = Number(process.env.AUTO_INDEX_INTERVAL_MIN ?? 10)) {
  if (g.__scheduler) return;
  const tick = () =>
    runScheduledSyncs()
      .then((r) => { if (r.length) console.log(`[auto-indexador] ${r.length} fonte(s) sincronizada(s)`, r.map((x) => x.report ?? x.error)); })
      .catch((e) => console.error("[auto-indexador]", (e as Error).message));
  g.__scheduler = setInterval(tick, Math.max(everyMinutes, 1) * 60_000);
  g.__scheduler.unref?.();
  setTimeout(tick, 30_000).unref?.(); // primeira passada logo depois do boot
  console.log(`[auto-indexador] ligado: verifica fontes a cada ${everyMinutes} min`);
}
