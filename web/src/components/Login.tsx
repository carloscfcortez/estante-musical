"use client";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import AuthCard from "./AuthCard";

const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
);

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
        <button className="btn-ghost w-full py-3" onClick={() => signIn("google", { callbackUrl: "/" })}>
          <GoogleIcon /> {t("auth.login.withGoogle")}
        </button>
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
