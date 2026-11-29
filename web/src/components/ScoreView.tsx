"use client";
import { useRouter } from "next/navigation";
import PdfViewer from "./PdfViewer";
import { useDeleteScore, useScore } from "@/lib/queries";
import { useTranslate } from "@tolgee/react";
import { categoryLabel, instrumentLabel } from "@/i18n/labels";

export default function ScoreView({ scoreId, embedded = false }: { scoreId: string; embedded?: boolean }) {
  const { t } = useTranslate();
  const { data: s, error } = useScore(scoreId);
  const del = useDeleteScore(s?.orchestra_id ?? "");
  const router = useRouter();
  if (error) return <p className="p-8 text-center text-slate-500">{t("score.notFound")}</p>;
  if (!s) return <p className="p-8 text-center text-slate-500">{t("common.loading")}</p>;
  const inst = instrumentLabel(t, s.instrument);

  return (
    <div className="space-y-3">
      {!embedded && (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold">{s.title}</h1>
            <p className="text-sm text-slate-500">{[s.composer, inst, categoryLabel(t, s.category), s.tags].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="flex gap-2">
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
      )}
      {s.source_type === "pdf" ? (
        <PdfViewer scoreId={s.id} />
      ) : s.embed_url ? (
        <iframe src={s.embed_url} className="h-[calc(100vh-10rem)] w-full rounded-xl border bg-white" allow="fullscreen" />
      ) : (
        <div className="card text-center text-sm text-slate-600">
          {t("score.externalSite")}{" "}
          <a className="text-indigo-600 underline" href={s.source_url ?? "#"} target="_blank" rel="noreferrer">{t("score.openUrl", { url: s.source_url ?? "" })}</a>
        </div>
      )}
    </div>
  );
}
