"use client";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import AuthCard from "./AuthCard";
import GoogleButton from "./GoogleButton";

export default function Login({ google, dev }: { google: boolean; dev: boolean }) {
  const { t } = useTranslate();
  const sp = useSearchParams();
  const [email, setEmail] = useState(sp.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [devEmail, setDevEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const notice = sp.get("ok") === "signup" ? t("auth.login.signupDone")
    : sp.get("ok") === "password" ? t("auth.login.passwordChanged") : null;

  return (
    <AuthCard title={t("auth.login.title")} subtitle={t("auth.subtitle")}>
      {notice && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {google && (
        <GoogleButton label={t("auth.login.withGoogle")} onClick={() => signIn("google", { callbackUrl: "/" })} />
      )}
      {google && <div className="flex items-center gap-3 text-xs text-slate-400"><hr className="flex-1" />{t("common.or")}<hr className="flex-1" /></div>}

      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null); setBusy(true);
        const r = await signIn("password", { email, password, redirect: false });
        setBusy(false);
        if (r?.ok) window.location.href = "/";
        else setErr(t("auth.wrongCredentials"));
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

      {dev && (
        <form className="space-y-2 border-t border-slate-200 pt-4" onSubmit={(e) => { e.preventDefault(); signIn("dev", { email: devEmail, callbackUrl: "/" }); }}>
          <label className="label">{t("auth.login.devTitle")}</label>
          <input className="input" type="email" required placeholder={t("auth.login.devPlaceholder")} value={devEmail} onChange={(e) => setDevEmail(e.target.value)} />
          <button className="btn-ghost w-full">{t("auth.login.devSubmit")}</button>
        </form>
      )}
    </AuthCard>
  );
}
