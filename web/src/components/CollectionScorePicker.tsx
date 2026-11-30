"use client";
import { useDeferredValue, useMemo, useState } from "react";
import { useTranslate } from "@tolgee/react";
import { useAddScoresToCollection, useCollectionScoreIds, useRemoveScoresFromCollection, useScores, useToggleCollectionScore } from "@/lib/queries";
import { instrumentLabel } from "@/i18n/labels";
import { errorMessage } from "@/lib/http";
import type { Collection, Part } from "@/lib/types";

// Escolher várias partituras (partes) para colocar na coleção. As que já estão nela vêm marcadas;
// desmarcar uma delas tira da coleção na hora.
export default function CollectionScorePicker({ orchestraId, collection, onClose }: { orchestraId: string; collection: Collection; onClose: () => void }) {
  const { t } = useTranslate();
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [onlyInside, setOnlyInside] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<string | null>(null);
  const { data: inside } = useCollectionScoreIds(collection.id);
  const insideSet = useMemo(() => new Set(inside?.score_ids ?? []), [inside]);
  const { data, isFetching, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useScores(orchestraId, { q: dq, category: "", source: "", instrument: "", collection: onlyInside ? collection.id : "" });
  const works = data?.pages.flatMap((p) => p.works) ?? [];
  const add = useAddScoresToCollection(orchestraId);
  const toggle = useToggleCollectionScore(orchestraId);
  const remove = useRemoveScoresFromCollection(orchestraId);
  const removeAll = async (ids: string[], title: string) => {
    if (!confirm(t("collections.confirmRemoveWork", { title, count: ids.length }))) return;
    setMsg(null);
    try {
      const r = await remove.mutateAsync({ collectionId: collection.id, scoreIds: ids });
      flip(ids, false);
      setMsg(t("collections.removed", { count: r.removed }));
    } catch (x) { setMsg(await errorMessage(x, t)); }
  };

  const label = (p: Part) => [instrumentLabel(t, p.instrument_key ?? p.instrument) ?? t("instrument.fullScoreShort"), p.part].filter(Boolean).join(" ");
  const flip = (ids: string[], on: boolean) => setSelected((prev) => {
    const next = new Set(prev);
    ids.forEach((i) => (on ? next.add(i) : next.delete(i)));
    return next;
  });

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{t("collections.pickerTitle", { name: collection.name })}</h2>
        <button className="btn-ghost" onClick={onClose}>{t("collections.done")}</button>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input className="input flex-1" placeholder={t("collections.pickerSearch")} value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={onlyInside} onChange={(e) => setOnlyInside(e.target.checked)} /> {t("collections.onlyInCollection")}
        </label>
      </div>

      <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
        {works.map((w) => {
          const free = w.parts.filter((p) => !insideSet.has(p.id)).map((p) => p.id);
          const ins = w.parts.filter((p) => insideSet.has(p.id)).map((p) => p.id);
          return (
            <li key={w.work_key} className="space-y-1 py-2">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium">{w.hymn_number ? `${w.hymn_number}. ` : ""}{w.title}{w.composer ? <span className="font-normal text-slate-500"> · {w.composer}</span> : null}</p>
                <div className="flex shrink-0 gap-3">
                  {free.length > 1 && <button className="text-xs text-indigo-600" onClick={() => flip(free, true)}>{t("collections.addAllParts")}</button>}
                  {ins.length > 0 && <button className="text-xs text-red-600" disabled={remove.isPending} onClick={() => removeAll(ins, w.title)}>{t("collections.removeAllParts")}{ins.length > 1 ? ` (${ins.length})` : ""}</button>}
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {w.parts.map((p) => {
                  const isIn = insideSet.has(p.id);
                  return (
                    <label key={p.id} className="flex items-center gap-1.5 text-sm">
                      <input type="checkbox" checked={isIn || selected.has(p.id)} disabled={toggle.isPending}
                        onChange={(e) => isIn ? toggle.mutate({ collectionId: collection.id, scoreId: p.id, inside: false }) : flip([p.id], e.target.checked)} />
                      {label(p)}{isIn && <span className="text-xs text-emerald-600">({t("collections.inCollection")})</span>}
                    </label>
                  );
                })}
              </div>
            </li>
          );
        })}
        {data && works.length === 0 && <li className="py-4 text-center text-sm text-slate-500">{t("collections.noResults")}</li>}
      </ul>
      {hasNextPage && (
        <button className="btn-ghost w-full" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
          {isFetchingNextPage || isFetching ? t("common.loading") : t("collections.loadMore")}
        </button>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-3">
        {msg && <p className="text-sm text-slate-600">{msg}</p>}
        <button className="btn-primary" disabled={!selected.size || add.isPending} onClick={async () => {
          setMsg(null);
          try {
            const r = await add.mutateAsync({ collectionId: collection.id, scoreIds: [...selected] });
            setSelected(new Set());
            setMsg(t("collections.added", { count: r.added }));
          } catch (x) { setMsg(await errorMessage(x, t)); }
        }}>{t("collections.addSelected", { count: selected.size })}</button>
      </div>
    </div>
  );
}
