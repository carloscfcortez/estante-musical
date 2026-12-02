"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import { signInWithPassword } from "@/lib/firebase-client";
import { errorMessage } from "@/lib/http";
import AuthCard from "./AuthCard";
import SocialSignIn from "./SocialSignIn";

export default function Login() {
  const { t } = useTranslate();
  const sp = useSearchParams();
  const [email, setEmail] = useState(sp.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <AuthCard title={t("auth.login.title")} subtitle={t("auth.subtitle")}>
      <SocialSignIn mode="login" busy={busy} setBusy={setBusy} setErr={setErr} />

      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null); setBusy(true);
        try { await signInWithPassword(email.trim(), password); window.location.href = "/"; }
        catch (x) { setErr((await errorMessage(x, t)) || null); setBusy(false); }
      }}>
        <div><label className="label">{t("common.email")}</label><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label">{t("common.password")}</label>
            <Link href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`} className="mb-1 text-xs text-indigo-600 hover:underline">{t("auth.login.forgotPassword")}</Link>
          </div>
          <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? t("auth.login.submitting") : t("auth.login.submit")}</button>
      </form>

      <p className="text-center text-sm text-slate-600">
        {t("auth.login.noAccount")} <Link href="/signup" className="font-medium text-indigo-600 hover:underline">{t("auth.login.createAccount")}</Link>
      </p>
    </AuthCard>
  );
}
