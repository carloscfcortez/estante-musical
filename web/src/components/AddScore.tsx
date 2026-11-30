"use client";
import { useState } from "react";
import { useAddScore } from "@/lib/queries";
import { errorMessage } from "@/lib/http";
import { INSTRUMENTS } from "@/lib/search/instruments";
import { useTranslate } from "@tolgee/react";
import { instrumentLabel } from "@/i18n/labels";

export default function AddScore({ orchestraId, onDone }: { orchestraId: string; onDone: () => void }) {
  const { t } = useTranslate();
  const add = useAddScore(orchestraId);
  const [mode, setMode] = useState<"file" | "url">("file");
  const [err, setErr] = useState<string | null>(null);

  return (
    <form className="card grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault(); setErr(null);
      const fd = new FormData(e.currentTarget);
      if (mode === "file") fd.delete("url"); else fd.delete("file");
      try { await add.mutateAsync(fd); onDone(); } catch (x) { setErr(await errorMessage(x, t)); }
    }}>
      <div className="flex gap-2 sm:col-span-2">
        <button type="button" className={mode === "file" ? "btn-primary" : "btn-ghost"} onClick={() => setMode("file")}>{t("addScore.uploadPdf")}</button>
        <button type="button" className={mode === "url" ? "btn-primary" : "btn-ghost"} onClick={() => setMode("url")}>{t("addScore.link")}</button>
      </div>
      {mode === "file"
        ? <div className="sm:col-span-2"><label className="label">{t("addScore.pdfFile")}</label><input name="file" type="file" accept="application/pdf,.pdf" required className="input" /></div>
        : <div className="sm:col-span-2"><label className="label">{t("addScore.linkLabel")}</label><input name="url" type="url" required placeholder="https://drive.google.com/file/d/…" className="input" /></div>}
      <div><label className="label">{t("addScore.titleLabel")}</label><input name="title" required className="input" placeholder={t("addScore.titlePlaceholder")} /></div>
      <div><label className="label">{t("addScore.composer")}</label><input name="composer" className="input" /></div>
      <div><label className="label">{t("addScore.category")}</label>
        <select name="category" className="input"><option value="worship">{t("category.worship")}</option><option value="orchestra">{t("category.orchestra")}</option></select>
      </div>
      <div><label className="label">{t("addScore.instrument")}</label>
        <select name="instrument" className="input"><option value="">{t("instrument.fullScoreOrAll")}</option>{INSTRUMENTS.map((i) => <option key={i.key} value={i.key}>{instrumentLabel(t, i.key)}</option>)}</select>
      </div>
      <div className="sm:col-span-2"><label className="label">{t("addScore.tags")}</label><input name="tags" className="input" placeholder={t("addScore.tagsPlaceholder")} /></div>
      {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={add.isPending}>{add.isPending ? t("common.sending") : t("addScore.submit")}</button>
        <button type="button" className="btn-ghost" onClick={onDone}>{t("editScore.cancel")}</button>
      </div>
    </form>
  );
}
