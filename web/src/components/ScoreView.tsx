"use client";
import { useRouter } from "next/navigation";
import PdfViewer from "./PdfViewer";
import FavoriteButton from "./FavoriteButton";
import EditScore from "./EditScore";
import CollectionsMenu from "./CollectionsMenu";
import { useState } from "react";
import { useDeleteScore, useScore } from "@/lib/queries";
import { useTranslate } from "@tolgee/react";
import { categoryLabel, instrumentLabel } from "@/i18n/labels";

export default function ScoreView({ scoreId, embedded = false }: { scoreId: string; embedded?: boolean }) {
  const { t } = useTranslate();
  const { data: s, error } = useScore(scoreId);
  const del = useDeleteScore(s?.orchestra_id ?? "");
  const router = useRouter();
  const [panel, setPanel] = useState<"edit" | "collections" | null>(null);
  if (error) return <p className="p-8 text-center text-slate-500">{t("score.notFound")}</p>;
  if (!s) return <p className="p-8 text-center text-slate-500">{t("common.loading")}</p>;
  const inst = instrumentLabel(t, s.instrument);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!embedded && (
      <div className="mx-auto max-h-[60dvh] w-full max-w-5xl shrink-0 space-y-3 overflow-auto px-4 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold">{s.title}</h1>
            <p className="text-sm text-slate-500">{[s.composer, inst, categoryLabel(t, s.category), s.tags].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <FavoriteButton scoreId={s.id} orchestraId={s.orchestra_id} favorite={s.favorite} withLabel />
            <button className={panel === "collections" ? "btn-primary" : "btn-ghost"} onClick={() => setPanel((p) => (p === "collections" ? null : "collections"))}>
              {t("collections.addTo")}{s.collection_ids.length ? ` (${s.collection_ids.length})` : ""}
            </button>
            {s.can_edit && <button className={panel === "edit" ? "btn-primary" : "btn-ghost"} onClick={() => setPanel((p) => (p === "edit" ? null : "edit"))}>{t("editScore.edit")}</button>}
            {s.source_type === "pdf" && <a className="btn-ghost" href={`/api/scores/${s.id}/file`} download={s.file_name ?? undefined}>{t("score.download")}</a>}
            {s.source_url && <a className="btn-ghost" href={s.source_url} target="_blank" rel="noreferrer">{t("score.openSource")}</a>}
            {s.can_delete && (
              <button className="btn-ghost text-red-600" onClick={async () => {
                if (!confirm(t("score.confirmDelete"))) return;
                await del.mutateAsync(s.id); router.replace(`/orchestras/${s.orchestra_id}`);
              }}>{t("common.delete")}</button>
            )}
          </div>
        </div>
        {panel === "edit" && <EditScore score={s} onDone={() => setPanel(null)} />}
        {panel === "collections" && (
          <CollectionsMenu scoreId={s.id} orchestraId={s.orchestra_id} inside={s.collection_ids} canShare={s.can_delete} />
        )}
      </div>
      )}
      {s.source_type === "pdf" ? (
        <PdfViewer scoreId={s.id} />
      ) : s.embed_url ? (
        <iframe src={s.embed_url} className="min-h-0 w-full flex-1 border-0 bg-white" allow="fullscreen" />
      ) : (
        <div className="card mx-4 text-center text-sm text-slate-600">
          {t("score.externalSite")}{" "}
          <a className="text-indigo-600 underline" href={s.source_url ?? "#"} target="_blank" rel="noreferrer">{t("score.openUrl", { url: s.source_url ?? "" })}</a>
        </div>
      )}
    </div>
  );
}
