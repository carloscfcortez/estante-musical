"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import { signIn } from "next-auth/react";
import AuthCard from "@/components/AuthCard";
import GoogleButton from "@/components/GoogleButton";
import { errorMessage, http } from "@/lib/http";

export default function SignupForm({ google }: { google: boolean }) {
  const { t } = useTranslate();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <AuthCard title={t("auth.signup.title")} subtitle={t("auth.signup.subtitle")}>
      {google && (
        <>
          <GoogleButton label={t("auth.signup.withGoogle")} onClick={() => signIn("google", { callbackUrl: "/" })} />
          <div className="flex items-center gap-3 text-xs text-slate-400"><hr className="flex-1" />{t("common.or")}<hr className="flex-1" /></div>
        </>
      )}
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null);
        if (password !== confirm) return setErr(t("auth.passwordMismatch"));
        setBusy(true);
        try {
          await http.post("auth/signup", { json: { name, email, password } });
          router.push(`/login?ok=signup&email=${encodeURIComponent(email)}`);
        } catch (x) { setErr(await errorMessage(x, t)); setBusy(false); }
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
