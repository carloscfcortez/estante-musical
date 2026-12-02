"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useTranslate } from "@tolgee/react";
import AuthCard from "@/components/AuthCard";
import { errorMessage } from "@/lib/http";
import { sendPasswordReset } from "@/lib/firebase-client";

function Form() {
  const { t } = useTranslate();
  const [email, setEmail] = useState(useSearchParams().get("email") ?? "");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (sent) return (
    <>
      <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{t("auth.forgot.sent")}</p>
      <p className="text-center text-sm text-slate-500">{t("auth.forgot.checkSpam")}</p>
      <Link href="/login" className="btn-ghost w-full">{t("auth.forgot.backToLogin")}</Link>
    </>
  );

  return (
    <>
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null); setBusy(true);
        try { await sendPasswordReset(email.trim()); setSent(true); }
        catch (x) { setErr((await errorMessage(x, t)) || null); }
        setBusy(false);
      }}>
        <div><label className="label">{t("auth.forgot.emailLabel")}</label><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? t("common.sending") : t("auth.forgot.submit")}</button>
      </form>
      <p className="text-center text-sm"><Link href="/login" className="text-indigo-600 hover:underline">{t("auth.forgot.backToLogin")}</Link></p>
    </>
  );
}

export default function ForgotPassword() {
  const { t } = useTranslate();
  return (
    <AuthCard title={t("auth.forgot.title")} subtitle={t("auth.forgot.subtitle")}>
      <Suspense><Form /></Suspense>
    </AuthCard>
  );
}
