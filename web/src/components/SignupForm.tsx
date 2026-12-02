"use client";
import Link from "next/link";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import AuthCard from "@/components/AuthCard";
import SocialSignIn from "@/components/SocialSignIn";
import { signUpWithPassword } from "@/lib/firebase-client";
import { errorMessage } from "@/lib/http";

export default function SignupForm() {
  const { t } = useTranslate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <AuthCard title={t("auth.signup.title")} subtitle={t("auth.signup.subtitle")}>
      <SocialSignIn mode="signup" busy={busy} setBusy={setBusy} setErr={setErr} />
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null);
        if (!name.trim()) return setErr(t("errors.yourNameRequired"));
        if (password !== confirm) return setErr(t("auth.passwordMismatch"));
        if (password.length < 8) return setErr(t("errors.passwordTooShort"));
        setBusy(true);
        try { await signUpWithPassword(name.trim(), email.trim(), password); window.location.href = "/"; }
        catch (x) { setErr((await errorMessage(x, t)) || null); setBusy(false); }
      }}>
        <div><label className="label">{t("common.name")}</label><input className="input" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label">{t("common.email")}</label><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label">{t("auth.signup.passwordHint")}</label><input className="input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <div><label className="label">{t("auth.signup.confirmPassword")}</label><input className="input" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? t("auth.signup.submitting") : t("auth.signup.submit")}</button>
      </form>
      <p className="text-center text-sm text-slate-600">{t("auth.signup.hasAccount")} <Link href="/login" className="font-medium text-indigo-600 hover:underline">{t("auth.signup.login")}</Link></p>
    </AuthCard>
  );
}
