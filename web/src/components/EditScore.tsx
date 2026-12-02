"use client";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import { useUpdateScore } from "@/lib/queries";
import { errorMessage } from "@/lib/http";
import { INSTRUMENTS } from "@/lib/search/instruments";
import { instrumentLabel, scoreInstrumentLabel } from "@/i18n/labels";
import type { ScoreDetail } from "@/lib/types";
import dynamic from "next/dynamic";

const RichTextEditor = dynamic(() => import("./RichTextEditor"), { ssr: false });

// Formulário para editar as informações de uma partitura (título, compositor, categoria, instrumento, hino, tags, link).
export default function EditScore({ score, onDone }: { score: ScoreDetail; onDone: () => void }) {
  const { t } = useTranslate();
  const update = useUpdateScore(score.orchestra_id);
  const [err, setErr] = useState<string | null>(null);
  const known = INSTRUMENTS.some((i) => i.key === score.instrument);
  const linkEditable = (score.source_type === "site" || score.source_type === "drive") && !score.source_id;
  const isText = score.source_type === "text";
  const [content, setContent] = useState(score.content_html ?? "");

  return (
    <form className="card grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault(); setErr(null);
      const f = new FormData(e.currentTarget);
      const v = (k: string) => String(f.get(k) ?? "");
      if (isText && !content) return setErr(t("addScore.textError"));
      try {
        await update.mutateAsync({
          id: score.id, title: v("title"), composer: v("composer"), category: v("category"), instrument: v("instrument"),
          tags: v("tags"), hymn_number: v("hymn_number"), ...(linkEditable ? { source_url: v("source_url") } : {}),
          ...(isText ? { content } : {}),
        });
        onDone();
      } catch (x) { setErr(await errorMessage(x, t)); }
    }}>
      <h2 className="font-semibold sm:col-span-2">{t("editScore.title")}</h2>
      <div><label className="label">{t("addScore.titleLabel")}</label><input name="title" required defaultValue={score.title} className="input" /></div>
      <div><label className="label">{t("addScore.composer")}</label><input name="composer" defaultValue={score.composer ?? ""} className="input" /></div>
      <div><label className="label">{t("addScore.category")}</label>
        <select name="category" defaultValue={score.category} className="input"><option value="worship">{t("category.worship")}</option><option value="orchestra">{t("category.orchestra")}</option></select>
      </div>
      <div><label className="label">{t("addScore.instrument")}</label>
        <select name="instrument" defaultValue={score.instrument ?? ""} className="input">
          <option value="">{t("instrument.fullScoreOrAll")}</option>
          {!known && score.instrument && <option value={score.instrument}>{t("editScore.currentInstrument", { value: scoreInstrumentLabel(t, score) ?? score.instrument })}</option>}
          {INSTRUMENTS.map((i) => <option key={i.key} value={i.key}>{instrumentLabel(t, i.key)}</option>)}
        </select>
      </div>
      <div><label className="label">{t("editScore.hymnNumber")}</label><input name="hymn_number" type="number" min={0} defaultValue={score.hymn_number ?? ""} className="input" /></div>
      <div><label className="label">{t("addScore.tags")}</label><input name="tags" defaultValue={score.tags ?? ""} className="input" placeholder={t("addScore.tagsPlaceholder")} /></div>
      {linkEditable && <div className="sm:col-span-2"><label className="label">{t("editScore.link")}</label><input name="source_url" type="url" required defaultValue={score.source_url ?? ""} className="input" /></div>}
      {isText && (
        <div className="sm:col-span-2">
          <label className="label">{t("editScore.content")}</label>
          <RichTextEditor value={score.content_html ?? ""} onChange={setContent} placeholder={t("addScore.textPlaceholder")} className="h-80" />
        </div>
      )}
      {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={update.isPending}>{update.isPending ? t("editScore.saving") : t("editScore.save")}</button>
        <button type="button" className="btn-ghost" onClick={onDone}>{t("editScore.cancel")}</button>
      </div>
    </form>
  );
}
