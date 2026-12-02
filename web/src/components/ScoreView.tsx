"use client";
import { useRouter } from "next/navigation";
import PdfViewer from "./PdfViewer";
import ImageViewer from "./ImageViewer";
import TextScoreViewer from "./TextScoreViewer";
import FavoriteButton from "./FavoriteButton";
import EditScore from "./EditScore";
import CollectionsMenu from "./CollectionsMenu";
import { useState, type ReactNode } from "react";
import { useDeleteScore, useScore } from "@/lib/queries";
import { useTranslate } from "@tolgee/react";
import { categoryLabel, instrumentLabel } from "@/i18n/labels";

const item = "block w-full px-3 py-2 text-left hover:bg-slate-50";

// back: link de voltar, mostrado na mesma linha do título.
export default function ScoreView({ scoreId, embedded = false, back }: { scoreId: string; embedded?: boolean; back?: ReactNode }) {
  const { t } = useTranslate();
  const { data: s, error } = useScore(scoreId);
  const del = useDeleteScore(s?.orchestra_id ?? "");
  const router = useRouter();
  const [panel, setPanel] = useState<"edit" | "collections" | null>(null);
  const [menu, setMenu] = useState(false);
  if (error) return <p className="p-8 text-center text-slate-500">{t("score.notFound")}</p>;
  if (!s) return <p className="p-8 text-center text-slate-500">{t("common.loading")}</p>;
  const inst = instrumentLabel(t, s.instrument);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!embedded && (
      <div className="mx-auto w-full max-w-5xl shrink-0 space-y-2 px-4 py-2">
        <div className="flex items-center gap-3">
          {back}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold leading-tight">{s.title}</h1>
            <p className="truncate text-xs text-slate-500">{[s.composer, inst, categoryLabel(t, s.category), s.tags].filter(Boolean).join(" · ")}</p>
          </div>
          <FavoriteButton scoreId={s.id} orchestraId={s.orchestra_id} favorite={s.favorite} />
          <div className="relative shrink-0">
            <button type="button" aria-haspopup="menu" aria-expanded={menu} aria-label={t("common.moreActions")} title={t("common.moreActions")}
              onClick={() => setMenu((v) => !v)} className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                <div role="menu" className="absolute right-0 z-20 mt-1 w-52 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg" onClick={() => setMenu(false)}>
                  <button role="menuitem" className={item} onClick={() => setPanel((p) => (p === "collections" ? null : "collections"))}>
                    {t("collections.addTo")}{s.collection_ids.length ? ` (${s.collection_ids.length})` : ""}
                  </button>
                  {s.can_edit && <button role="menuitem" className={item} onClick={() => setPanel((p) => (p === "edit" ? null : "edit"))}>{t("editScore.edit")}</button>}
                  {(s.source_type === "pdf" || (s.source_type === "image" && s.page_count === 1)) && <a role="menuitem" className={item} href={`/api/scores/${s.id}/file`} download={s.file_name ?? undefined}>{t("score.download")}</a>}
                  {s.source_url && <a role="menuitem" className={item} href={s.source_url} target="_blank" rel="noreferrer">{t("score.openSource")}</a>}
                  {s.can_delete && (
                    <button role="menuitem" className={`${item} text-red-600`} onClick={async () => {
                      if (!confirm(t("score.confirmDelete"))) return;
                      await del.mutateAsync(s.id); router.replace(`/orchestras/${s.orchestra_id}`);
                    }}>{t("common.delete")}</button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        {panel && (
          <div className="max-h-[60dvh] overflow-auto">
            {panel === "edit" && <EditScore score={s} onDone={() => setPanel(null)} />}
            {panel === "collections" && (
              <CollectionsMenu scoreId={s.id} orchestraId={s.orchestra_id} inside={s.collection_ids} canShare={s.can_delete} />
            )}
          </div>
        )}
      </div>
      )}
      {s.source_type === "pdf" ? (
        <PdfViewer scoreId={s.id} />
      ) : s.source_type === "image" ? (
        <ImageViewer scoreId={s.id} pages={s.page_count} />
      ) : s.source_type === "text" ? (
        <TextScoreViewer html={s.content_html ?? ""} />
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
