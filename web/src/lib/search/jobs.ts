import { syncSource, type SyncReport } from "./index";

/**
 * Sincronizações rodam em segundo plano no processo do Next (a fonte de exemplo leva alguns minutos).
 * SUPOSIÇÃO: um único servidor Node. Em serverless/vários servidores, trocar por uma fila.
 */
type Job = { running: boolean; done: number; total: number; startedAt: string; report?: SyncReport; error?: string };
const jobs = (globalThis as unknown as { __syncJobs?: Map<number, Job> }).__syncJobs ??= new Map();

export function syncStatus(sourceId: number): Job | undefined {
  return jobs.get(sourceId);
}

export function startSync(sourceId: number, userId?: string): Job {
  const cur = jobs.get(sourceId);
  if (cur?.running) return cur;
  const job: Job = { running: true, done: 0, total: 0, startedAt: new Date().toISOString() };
  jobs.set(sourceId, job);
  syncSource(sourceId, { userId, onProgress: (d, t) => { job.done = d; job.total = t; } })
    .then((r) => { job.report = r; })
    .catch((e) => { job.error = (e as Error).message; })
    .finally(() => { job.running = false; });
  return job;
}
