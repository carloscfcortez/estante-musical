"use client";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import { useCollections, useCreateCollection, useDeleteCollection, useRenameCollection } from "@/lib/queries";
import { errorMessage } from "@/lib/http";
import type { Collection } from "@/lib/types";
import CollectionScorePicker from "@/components/CollectionScorePicker";
import Modal from "@/components/Modal";

// Lista as coleções da orquestra e as pessoais, para criar, renomear e excluir.
export default function CollectionsManager({ orchestraId, canShare, onPick }: { orchestraId: string; canShare: boolean; onPick: (id: string) => void }) {
  const [picking, setPicking] = useState<Collection | null>(null);
  const { t } = useTranslate();
  const { data: list } = useCollections(orchestraId);
  const create = useCreateCollection(orchestraId);
  const rename = useRenameCollection(orchestraId);
  const del = useDeleteCollection(orchestraId);
  // form: null = fechado; { id: null } = nova coleção; { id } = editar
  const [form, setForm] = useState<{ id: string | null; name: string; shared: boolean } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const openForm = (c?: Collection) => { setErr(null); setForm(c ? { id: c.id, name: c.name, shared: c.shared } : { id: null, name: "", shared: false }); };

  const current = picking ? list?.find((c) => c.id === picking.id) ?? picking : null;
  return (
    <div className="card space-y-3">
      {current && (
        <Modal onClose={() => setPicking(null)} label={current.name}>
          <CollectionScorePicker orchestraId={orchestraId} collection={current} onClose={() => setPicking(null)} />
        </Modal>
      )}
      {form && (
        <Modal onClose={() => setForm(null)} label={form.id ? t("collections.editTitle") : t("collections.new")}>
          <form className="card space-y-3" onSubmit={async (e) => {
            e.preventDefault(); setErr(null);
            try {
              if (form.id) {
                await rename.mutateAsync({ id: form.id, name: form.name });
                setForm(null);
              } else {
                const shared = canShare && form.shared;
                const r = await create.mutateAsync({ name: form.name, shared });
                setForm(null);
                // coleção nova: já abre o seletor de partituras
                setPicking({ id: r.id, orchestra_id: orchestraId, name: form.name.trim(), shared, score_count: 0, can_edit: true });
              }
            } catch (x) { setErr(await errorMessage(x, t)); }
          }}>
            <h2 className="font-semibold">{form.id ? t("collections.editTitle") : t("collections.new")}</h2>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-600">{t("collections.name")}</span>
              <input autoFocus className="input w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("collections.namePlaceholder")} required maxLength={80} />
            </label>
            {canShare && !form.id && (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={form.shared} onChange={(e) => setForm({ ...form, shared: e.target.checked })} /> {t("collections.createShared")}
              </label>
            )}
            {err && <p className="text-sm text-red-600">{err}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setForm(null)}>{t("editScore.cancel")}</button>
              <button className="btn-primary" disabled={create.isPending || rename.isPending || !form.name.trim()}>{form.id ? t("collections.save") : t("collections.create")}</button>
            </div>
          </form>
        </Modal>
      )}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{t("collections.manage")}</h2>
        <button className="btn-primary" onClick={() => openForm()}>+ {t("collections.new")}</button>
      </div>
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
                <button className="text-xs text-indigo-600" onClick={() => openForm(c)}>{t("collections.rename")}</button>
                <button className="text-xs text-red-600" onClick={() => {
                  if (confirm(t("collections.confirmDelete", { name: c.name }))) del.mutate(c.id);
                }}>{t("common.delete")}</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
