"use client";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import { useCollections, useCreateCollection, useDeleteCollection, useRenameCollection } from "@/lib/queries";
import { errorMessage } from "@/lib/http";
import type { Collection } from "@/lib/types";
import CollectionScorePicker from "@/components/CollectionScorePicker";

// Lista as coleções da orquestra e as pessoais, para criar, renomear e excluir.
export default function CollectionsManager({ orchestraId, canShare, onPick }: { orchestraId: string; canShare: boolean; onPick: (id: string) => void }) {
  const [picking, setPicking] = useState<Collection | null>(null);
  const { t } = useTranslate();
  const { data: list } = useCollections(orchestraId);
  const create = useCreateCollection(orchestraId);
  const rename = useRenameCollection(orchestraId);
  const del = useDeleteCollection(orchestraId);
  const [name, setName] = useState("");
  const [shared, setShared] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (picking) {
    const current = list?.find((c) => c.id === picking.id) ?? picking;
    return <CollectionScorePicker orchestraId={orchestraId} collection={current} onClose={() => setPicking(null)} />;
  }

  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">{t("collections.manage")}</h2>
      {list?.length === 0 && <p className="text-sm text-slate-500">{t("collections.none")}</p>}
      <ul className="divide-y divide-slate-100">
        {list?.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2">
            <button className="min-w-0 flex-1 text-left" onClick={() => (c.can_edit ? setPicking(c) : onPick(c.id))}>
              <p className="truncate text-sm font-medium">{c.name}</p>
              <p className="text-xs text-slate-500">{c.shared ? t("collections.sharedHint") : t("collections.personalHint")} · {t("collections.count", { count: c.score_count })}</p>
            </button>
            <button className="text-xs text-slate-600" onClick={() => onPick(c.id)}>{t("collections.viewScores")}</button>
            {c.can_edit && (
              <>
                <button className="text-xs font-medium text-indigo-600" onClick={() => setPicking(c)}>{t("collections.addScores")}</button>
                <button className="text-xs text-indigo-600" onClick={() => {
                  const n = prompt(t("collections.rename"), c.name);
                  if (n && n.trim() && n !== c.name) rename.mutate({ id: c.id, name: n });
                }}>{t("collections.rename")}</button>
                <button className="text-xs text-red-600" onClick={() => {
                  if (confirm(t("collections.confirmDelete", { name: c.name }))) del.mutate(c.id);
                }}>{t("common.delete")}</button>
              </>
            )}
          </li>
        ))}
      </ul>
      <form className="space-y-2 border-t border-slate-100 pt-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null);
        try { await create.mutateAsync({ name, shared: canShare && shared }); setName(""); }
        catch (x) { setErr(await errorMessage(x, t)); }
      }}>
        <div className="flex gap-2">
          <input className="input flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("collections.namePlaceholder")} required maxLength={80} />
          <button className="btn-primary" disabled={create.isPending || !name.trim()}>{t("collections.create")}</button>
        </div>
        {canShare && (
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /> {t("collections.createShared")}
          </label>
        )}
        {err && <p className="text-sm text-red-600">{err}</p>}
      </form>
    </div>
  );
}
