"use client";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import { useCollections, useCreateCollection, useToggleCollectionScore } from "@/lib/queries";
import { errorMessage } from "@/lib/http";

// Painel para colocar/tirar a partitura das coleções e criar uma coleção nova.
export default function CollectionsMenu({ scoreId, orchestraId, inside, canShare }: {
  scoreId: string; orchestraId: string; inside: string[]; canShare: boolean;
}) {
  const { t } = useTranslate();
  const { data: list } = useCollections(orchestraId);
  const toggle = useToggleCollectionScore(orchestraId);
  const create = useCreateCollection(orchestraId);
  const [name, setName] = useState("");
  const [shared, setShared] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const has = new Set(inside);
  const editable = (list ?? []).filter((c) => c.can_edit);

  const group = (sharedGroup: boolean) => {
    const items = editable.filter((c) => c.shared === sharedGroup);
    if (!items.length) return null;
    return (
      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">{sharedGroup ? t("collections.shared") : t("collections.personal")}</p>
        <ul className="space-y-1">
          {items.map((c) => (
            <li key={c.id}>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={has.has(c.id)} disabled={toggle.isPending}
                  onChange={(e) => toggle.mutate({ collectionId: c.id, scoreId, inside: e.target.checked })} />
                {c.name}
              </label>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">{t("collections.title")}</h2>
      {editable.length === 0 && <p className="text-sm text-slate-500">{t("collections.none")}</p>}
      {group(true)}
      {group(false)}
      <form className="space-y-2 border-t border-slate-100 pt-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null);
        try {
          const r = await create.mutateAsync({ name, shared: canShare && shared });
          await toggle.mutateAsync({ collectionId: r.id, scoreId, inside: true });
          setName("");
        } catch (x) { setErr(await errorMessage(x, t)); }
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
