"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { errorMessage, http } from "@/lib/http";

/** Fontes da orquestra + auto indexador (cadastrar URL, frequência, subpáginas, indexar agora). */

type Job = { running: boolean; done: number; total: number; auto?: boolean; error?: string; report?: Report };
type Report = { added: number; unchanged: number; removed: number; errors: string[]; finishedAt: string };
export type Source = {
  id: number; kind: "website" | "gdrive"; name: string; location: string; category: string;
  auto_sync_hours: number; crawl_depth: number; last_sync: string | null; next_sync_at: string | null;
  last_report: Report | null; score_count: number; job: Job | null;
};

const FREQ = [
  { h: 0, label: "Só manual" }, { h: 6, label: "A cada 6 horas" }, { h: 12, label: "A cada 12 horas" },
  { h: 24, label: "Todo dia" }, { h: 72, label: "A cada 3 dias" }, { h: 168, label: "Toda semana" },
];
const DEPTH = [
  { d: 0, label: "Só esta página" }, { d: 1, label: "Esta página + subpáginas" }, { d: 2, label: "Até 2 níveis de subpáginas" },
];
const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");

function useSources(orchestraId: string) {
  return useQuery({
    queryKey: ["sources", orchestraId],
    queryFn: () => http.get("sources", { searchParams: { orchestraId } }).json<Source[]>(),
    // enquanto alguma fonte estiver indexando, atualiza o progresso a cada 3 s
    refetchInterval: (q) => (q.state.data?.some((s) => s.job?.running) ? 3000 : false),
  });
}

export default function SourcesPanel({ orchestraId, isAdmin }: { orchestraId: string; isAdmin: boolean }) {
  const qc = useQueryClient();
  const { data: sources, isLoading } = useSources(orchestraId);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["sources", orchestraId] });
    qc.invalidateQueries({ queryKey: ["scores", orchestraId] });
  };
  const [err, setErr] = useState<string | null>(null);
  const onError = async (e: unknown) => setErr(await errorMessage(e));

  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => http.post("sources", { json: { orchestraId, ...b } }).json(),
    onSuccess: () => { setErr(null); refresh(); setForm(empty); }, onError,
  });
  const sync = useMutation({ mutationFn: (id: number) => http.post(`sources/${id}/sync`).json(), onSuccess: refresh, onError });
  const update = useMutation({
    mutationFn: ({ id, ...b }: { id: number; autoSyncHours?: number; crawlDepth?: number }) => http.patch(`sources/${id}`, { json: b }).json(),
    onSuccess: refresh, onError,
  });
  const remove = useMutation({ mutationFn: (id: number) => http.delete(`sources/${id}`).json(), onSuccess: refresh, onError });

  const empty = { name: "", location: "", category: "louvor", autoSyncHours: 24, crawlDepth: 0 };
  const [form, setForm] = useState(empty);
  const kind = /drive\.google\.com\/(drive\/(u\/\d+\/)?folders|embeddedfolderview)/.test(form.location) ? "gdrive" : "website";

  return (
    <div className="space-y-4">
      {isAdmin && (
        <form
          className="card space-y-3"
          onSubmit={(e) => { e.preventDefault(); create.mutate({ ...form, kind }); }}
        >
          <div>
            <h2 className="font-semibold">Auto indexador</h2>
            <p className="text-xs text-slate-500">
              Cole o link de um site (ex.: Google Sites) ou de uma pasta do Google Drive. O app abre cada link, entra nas pastas do Drive
              e indexa os PDFs. Depois, reindexa sozinho na frequência escolhida. As pastas precisam estar públicas (qualquer pessoa com o link).
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Link</label>
              <input className="input" required placeholder="https://sites.google.com/view/…/hinos-da-harpa" value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })} />
              {form.location && <p className="mt-1 text-xs text-slate-500">{kind === "gdrive" ? "Pasta do Google Drive" : "Site"}</p>}
            </div>
            <div>
              <label className="label">Nome</label>
              <input className="input" required placeholder="Hinos da Harpa" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Categoria</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="louvor">Louvor</option><option value="orquestra">Orquestra</option>
              </select>
            </div>
            <div>
              <label className="label">Reindexar</label>
              <select className="input" value={form.autoSyncHours} onChange={(e) => setForm({ ...form, autoSyncHours: Number(e.target.value) })}>
                {FREQ.map((f) => <option key={f.h} value={f.h}>{f.label}</option>)}
              </select>
            </div>
            {kind === "website" && (
              <div>
                <label className="label">Páginas</label>
                <select className="input" value={form.crawlDepth} onChange={(e) => setForm({ ...form, crawlDepth: Number(e.target.value) })}>
                  {DEPTH.map((d) => <option key={d.d} value={d.d}>{d.label}</option>)}
                </select>
              </div>
            )}
          </div>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className="btn-primary" disabled={create.isPending}>{create.isPending ? "Cadastrando…" : "Cadastrar e indexar"}</button>
        </form>
      )}

      <ul className="card divide-y divide-slate-100 p-0">
        {isLoading && <li className="p-6 text-center text-sm text-slate-500">Carregando…</li>}
        {sources?.length === 0 && <li className="p-6 text-center text-sm text-slate-500">Nenhuma fonte cadastrada.</li>}
        {sources?.map((s) => {
          const r = s.job?.report ?? s.last_report;
          return (
            <li key={s.id} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl">{s.kind === "gdrive" ? "🗂️" : "🔗"}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.name} <span className="text-xs font-normal text-slate-500">· {s.score_count} partituras</span></p>
                  <a href={s.location} target="_blank" rel="noreferrer" className="block truncate text-xs text-indigo-600 hover:underline">{s.location}</a>
                </div>
                {isAdmin && (
                  <>
                    <button className="btn-ghost px-3 py-1" disabled={s.job?.running || sync.isPending} onClick={() => sync.mutate(s.id)}>
                      {s.job?.running ? "Indexando…" : "Indexar agora"}
                    </button>
                    <button className="text-xs text-red-600" onClick={() => {
                      if (confirm(`Remover a fonte "${s.name}" e as ${s.score_count} partituras indexadas por ela?`)) remove.mutate(s.id);
                    }}>remover</button>
                  </>
                )}
              </div>

              {s.job?.running && (
                <div>
                  <div className="h-1.5 overflow-hidden rounded bg-slate-100">
                    <div className="h-full bg-indigo-500 transition-all" style={{ width: s.job.total ? `${(100 * s.job.done) / s.job.total}%` : "15%" }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {s.job.total ? `${s.job.done} de ${s.job.total} arquivos novos` : "Lendo o site e as pastas do Drive…"}{s.job.auto ? " (automático)" : ""}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                {isAdmin ? (
                  <select className="rounded border border-slate-200 bg-white px-1 py-0.5" value={s.auto_sync_hours}
                    onChange={(e) => update.mutate({ id: s.id, autoSyncHours: Number(e.target.value) })}>
                    {FREQ.map((f) => <option key={f.h} value={f.h}>{f.label}</option>)}
                  </select>
                ) : <span>{FREQ.find((f) => f.h === s.auto_sync_hours)?.label ?? `A cada ${s.auto_sync_hours} h`}</span>}
                {isAdmin && s.kind === "website" && (
                  <select className="rounded border border-slate-200 bg-white px-1 py-0.5" value={s.crawl_depth}
                    onChange={(e) => update.mutate({ id: s.id, crawlDepth: Number(e.target.value) })}>
                    {DEPTH.map((d) => <option key={d.d} value={d.d}>{d.label}</option>)}
                  </select>
                )}
                <span>Última: {fmt(s.last_sync)}</span>
                {s.auto_sync_hours > 0 && <span>Próxima: {fmt(s.next_sync_at)}</span>}
                {r && <span>+{r.added} novas · {r.unchanged} iguais · −{r.removed} removidas</span>}
              </div>
              {s.job?.error && <p className="text-xs text-red-600">{s.job.error}</p>}
              {r?.errors?.length ? (
                <details className="text-xs text-amber-700">
                  <summary>{r.errors.length} aviso(s), por exemplo pastas privadas ou fora do ar. Nesse caso nada é removido.</summary>
                  <ul className="mt-1 list-disc pl-5">{r.errors.slice(0, 20).map((e, i) => <li key={i}>{e}</li>)}</ul>
                </details>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
