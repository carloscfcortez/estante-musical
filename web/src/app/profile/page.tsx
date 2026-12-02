"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import { signOutSession } from "@/lib/firebase-client";
import { useDeleteAccount, useMe, useUpdateMe } from "@/lib/queries";
import { errorMessage } from "@/lib/http";
import { INSTRUMENTS } from "@/lib/search/instruments";
import { useTranslate } from "@tolgee/react";
import { instrumentLabel } from "@/i18n/labels";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function Profile() {
  const { t } = useTranslate();
  const router = useRouter();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [name, setName] = useState("");
  const [inst, setInst] = useState("");
  const [part, setPart] = useState("");
  const [saved, setSaved] = useState(false);
  const del = useDeleteAccount();
  const [confirmWord, setConfirmWord] = useState("");
  const [delErr, setDelErr] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    setName(me.name ?? "");
    const [k, p] = (me.instrument ?? "").split(":");
    setInst(k ?? ""); setPart(p ?? "");
  }, [me]);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-lg p-4">
        <form className="card space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          await update.mutateAsync({ name, instrument: inst ? (part ? `${inst}:${part}` : inst) : null });
          setSaved(true); setTimeout(() => setSaved(false), 2000);
        }}>
          <h1 className="text-lg font-semibold">{t("profile.title")}</h1>
          <div><label className="label">{t("common.email")}</label><p className="text-sm">{me?.email}</p></div>
          <div><label className="label">{t("common.name")}</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="label">{t("profile.instrument")}</label>
              <select className="input" value={inst} onChange={(e) => setInst(e.target.value)}>
                <option value="">{t("instrument.none")}</option>
                {INSTRUMENTS.map((i) => <option key={i.key} value={i.key}>{instrumentLabel(t, i.key)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">{t("profile.part")}</label>
              <select className="input" value={part} onChange={(e) => setPart(e.target.value)} disabled={!inst}>
                <option value="">—</option>{[1, 2, 3].map((n) => <option key={n} value={String(n)}>{t("instrument.partOrdinal", { n })}</option>)}
              </select>
            </div>
          </div>
          <p className="text-xs text-slate-500">{t("profile.hint")}</p>
          <div><label className="label">{t("language.label")}</label><LanguageSwitcher align="left" /></div>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={update.isPending}>{saved ? t("common.saved") : t("common.save")}</button>
            <button type="button" className="btn-ghost" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
              {t("common.back")}
            </button>
          </div>
        </form>

        <section className="card mt-4 space-y-2 border-red-200">
          <h2 className="font-semibold text-red-700">{t("profile.deleteTitle")}</h2>
          <p className="text-sm text-slate-500">{t("profile.deleteHint")}</p>
          <p className="text-sm text-slate-500">{t("profile.deleteOwnerHint")}</p>
          <input className="input" placeholder={t("profile.deleteConfirmPlaceholder")} value={confirmWord} onChange={(e) => setConfirmWord(e.target.value)} />
          {delErr && <p className="text-sm text-red-600">{delErr}</p>}
          <button type="button" className="btn-ghost text-red-600"
            disabled={confirmWord.trim().toUpperCase() !== t("profile.deleteConfirmWord") || del.isPending}
            onClick={async () => {
              if (!confirm(t("profile.deleteConfirm"))) return;
              setDelErr(null);
              try {
                await del.mutateAsync();
                await signOutSession();
                window.location.href = "/";
              } catch (e) { setDelErr(await errorMessage(e, t)); }
            }}>{del.isPending ? t("profile.deleting") : t("profile.deleteSubmit")}</button>
        </section>
      </main>
    </>
  );
}
