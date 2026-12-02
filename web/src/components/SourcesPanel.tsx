"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTolgee, useTranslate } from "@tolgee/react";
import { errorMessage, http } from "@/lib/http";
import { useCollections } from "@/lib/queries";

/** Fontes da orquestra + auto indexador (cadastrar URL, frequência, subpáginas, indexar agora). */

type Job = { running: boolean; done: number; total: number; auto?: boolean; error?: string; report?: Report };
type Report = { added: number; unchanged: number; removed: number; errors: string[]; finishedAt: string };
export type Source = {
  id: number; kind: "website" | "gdrive"; name: string; location: string; category: string;
  auto_sync_hours: number; crawl_depth: number; last_sync: string | null; next_sync_at: string | null;
  last_report: Report | null; score_count: number; job: Job | null;
  collection_id: string | null; collection_name: string | null;
};

// Labels in i18n: sources.freq.<hours> and sources.depth.<levels>
const FREQ = [0, 6, 12, 24, 72, 168];
const DEPTH = [0, 1, 2];
const fmt = (d: string | null, locale: string) => (d ? new Date(d).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" }) : "—");

function useSources(orchestraId: string) {
  return useQuery({
    queryKey: ["sources", orchestraId],
    queryFn: () => http.get("sources", { searchParams: { orchestraId } }).json<Source[]>(),
    // enquanto alguma fonte estiver indexando, atualiza o progresso a cada 3 s
    refetchInterval: (q) => (q.state.data?.some((s) => s.job?.running) ? 3000 : false),
  });
}

export default function SourcesPanel({ orchestraId, isAdmin }: { orchestraId: string; isAdmin: boolean }) {
  const { t } = useTranslate();
  const locale = useTolgee(["language"]).getLanguage() ?? "pt-BR";
  const freqLabel = (h: number) => (FREQ.includes(h) ? t(`sources.freq.${h}`) : t("sources.everyHours", { hours: h }));
  const qc = useQueryClient();
  const { data: sources, isLoading } = useSources(orchestraId);
  const { data: allCollections } = useCollections(orchestraId);
  const shared = allCollections?.filter((c) => c.shared) ?? [];
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["sources", orchestraId] });
    qc.invalidateQueries({ queryKey: ["scores", orchestraId] });
    qc.invalidateQueries({ queryKey: ["collections", orchestraId] });
    qc.invalidateQueries({ queryKey: ["home"] });
  };
  const [err, setErr] = useState<string | null>(null);
  const onError = async (e: unknown) => setErr(await errorMessage(e, t));

  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => http.post("sources", { json: { orchestraId, ...b } }).json(),
    onSuccess: () => { setErr(null); refresh(); setForm(empty); }, onError,
  });
  const sync = useMutation({ mutationFn: (id: number) => http.post(`sources/${id}/sync`).json(), onSuccess: refresh, onError });
  const update = useMutation({
    mutationFn: ({ id, ...b }: { id: number; autoSyncHours?: number; crawlDepth?: number; collectionId?: string | null }) => http.patch(`sources/${id}`, { json: b }).json(),
    onSuccess: refresh, onError,
  });
  const remove = useMutation({ mutationFn: (id: number) => http.delete(`sources/${id}`).json(), onSuccess: refresh, onError });

  const empty = { name: "", location: "", category: "worship", autoSyncHours: 24, crawlDepth: 0, collectionName: "" };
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
            <h2 className="font-semibold">{t("sources.autoIndexer")}</h2>
            <p className="text-xs text-slate-500">
              {t("sources.intro")}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">{t("sources.link")}</label>
              <input className="input" required placeholder={t("sources.linkPlaceholder")} value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })} />
              {form.location && <p className="mt-1 text-xs text-slate-500">{kind === "gdrive" ? t("sources.kindDrive") : t("sources.kindSite")}</p>}
            </div>
            <div>
              <label className="label">{t("sources.name")}</label>
              <input className="input" required placeholder={t("sources.namePlaceholder")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">{t("sources.category")}</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="worship">{t("category.worship")}</option><option value="orchestra">{t("category.orchestra")}</option>
              </select>
            </div>
            <div>
              <label className="label">{t("sources.reindex")}</label>
              <select className="input" value={form.autoSyncHours} onChange={(e) => setForm({ ...form, autoSyncHours: Number(e.target.value) })}>
                {FREQ.map((h) => <option key={h} value={h}>{freqLabel(h)}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">{t("sources.collection")}</label>
              <input className="input" list={`source-collections-${orchestraId}`} maxLength={80} placeholder={t("sources.collectionPlaceholder")}
                value={form.collectionName} onChange={(e) => setForm({ ...form, collectionName: e.target.value })} />
              <datalist id={`source-collections-${orchestraId}`}>
                {shared.map((c) => <option key={c.id} value={c.name} />)}
              </datalist>
              <p className="mt-1 text-xs text-slate-500">{t("sources.collectionHint")}</p>
            </div>
            {kind === "website" && (
              <div>
                <label className="label">{t("sources.pages")}</label>
                <select className="input" value={form.crawlDepth} onChange={(e) => setForm({ ...form, crawlDepth: Number(e.target.value) })}>
                  {DEPTH.map((d) => <option key={d} value={d}>{t(`sources.depth.${d}`)}</option>)}
                </select>
              </div>
            )}
          </div>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className="btn-primary" disabled={create.isPending}>{create.isPending ? t("sources.submitting") : t("sources.submit")}</button>
        </form>
      )}

      <ul className="card divide-y divide-slate-100 p-0">
        {isLoading && <li className="p-6 text-center text-sm text-slate-500">{t("common.loading")}</li>}
        {sources?.length === 0 && <li className="p-6 text-center text-sm text-slate-500">{t("sources.empty")}</li>}
        {sources?.map((s) => {
          const r = s.job?.report ?? s.last_report;
          return (
            <li key={s.id} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl">{s.kind === "gdrive" ? "🗂️" : "🔗"}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.name} <span className="text-xs font-normal text-slate-500">· {t("sources.scoreCount", { count: s.score_count })}</span></p>
                  <a href={s.location} target="_blank" rel="noreferrer" className="block truncate text-xs text-indigo-600 hover:underline">{s.location}</a>
                </div>
                {isAdmin && (
                  <>
                    <button className="btn-ghost px-3 py-1" disabled={s.job?.running || sync.isPending} onClick={() => sync.mutate(s.id)}>
                      {s.job?.running ? t("sources.indexing") : t("sources.indexNow")}
                    </button>
                    <button className="text-xs text-red-600" onClick={() => {
                      if (confirm(t("sources.confirmRemove", { name: s.name, count: s.score_count }))) remove.mutate(s.id);
                    }}>{t("sources.remove")}</button>
                  </>
                )}
              </div>

              {s.job?.running && (
                <div>
                  <div className="h-1.5 overflow-hidden rounded bg-slate-100">
                    <div className="h-full bg-indigo-500 transition-all" style={{ width: s.job.total ? `${(100 * s.job.done) / s.job.total}%` : "15%" }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {s.job.total ? t("sources.progress", { done: s.job.done, total: s.job.total }) : t("sources.reading")}{s.job.auto ? t("sources.auto") : ""}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                {isAdmin ? (
                  <select className="rounded border border-slate-200 bg-white px-1 py-0.5" value={s.auto_sync_hours}
                    onChange={(e) => update.mutate({ id: s.id, autoSyncHours: Number(e.target.value) })}>
                    {FREQ.map((h) => <option key={h} value={h}>{freqLabel(h)}</option>)}
                  </select>
                ) : <span>{freqLabel(s.auto_sync_hours)}</span>}
                {isAdmin && s.kind === "website" && (
                  <select className="rounded border border-slate-200 bg-white px-1 py-0.5" value={s.crawl_depth}
                    onChange={(e) => update.mutate({ id: s.id, crawlDepth: Number(e.target.value) })}>
                    {DEPTH.map((d) => <option key={d} value={d}>{t(`sources.depth.${d}`)}</option>)}
                  </select>
                )}
                {isAdmin ? (
                  <select className="max-w-48 rounded border border-slate-200 bg-white px-1 py-0.5" value={s.collection_id ?? ""} aria-label={t("sources.collection")}
                    onChange={(e) => update.mutate({ id: s.id, collectionId: e.target.value || null })}>
                    <option value="">{t("sources.noCollection")}</option>
                    {shared.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                ) : s.collection_name ? <span>{s.collection_name}</span> : null}
                <span>{t("sources.last", { date: fmt(s.last_sync, locale) })}</span>
                {s.auto_sync_hours > 0 && <span>{t("sources.next", { date: fmt(s.next_sync_at, locale) })}</span>}
                {r && <span>{t("sources.report", { added: r.added, unchanged: r.unchanged, removed: r.removed })}</span>}
              </div>
              {s.job?.error && <p className="text-xs text-red-600">{s.job.error}</p>}
              {r?.errors?.length ? (
                <details className="text-xs text-amber-700">
                  <summary>{t("sources.warnings", { count: r.errors.length })}</summary>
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
