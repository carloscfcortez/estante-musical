"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useTranslate } from "@tolgee/react";
import AuthCard from "@/components/AuthCard";
import { errorMessage, http } from "@/lib/http";
import { HTTPError } from "ky";

function Form() {
  const { t } = useTranslate();
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<{ text: string; expired: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!token) return (
    <>
      <p className="text-sm text-slate-600">{t("auth.reset.incompleteLink")}</p>
      <Link href="/forgot-password" className="btn-primary w-full">{t("auth.reset.requestNewLink")}</Link>
    </>
  );

  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setErr(null);
      if (password !== confirm) return setErr({ text: t("auth.passwordMismatch"), expired: false });
      setBusy(true);
      try { await http.post("auth/password/reset", { json: { token, password } }); router.push("/login?ok=password"); }
      catch (x) {
        const code = x instanceof HTTPError ? ((await x.response.clone().json().catch(() => null)) as { code?: string } | null)?.code : undefined;
        setErr({ text: await errorMessage(x, t), expired: code === "resetLinkExpired" });
        setBusy(false);
      }
    }}>
      <div><label className="label">{t("auth.reset.newPasswordHint")}</label><input className="input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      <div><label className="label">{t("auth.reset.confirmNewPassword")}</label><input className="input" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
      {err && <p className="text-sm text-red-600">{err.text} {err.expired && <Link href="/forgot-password" className="underline">{t("auth.reset.requestNewLink")}</Link>}</p>}
      <button className="btn-primary w-full py-3" disabled={busy}>{busy ? t("common.saving") : t("auth.reset.submit")}</button>
    </form>
  );
}

export default function ResetPassword() {
  const { t } = useTranslate();
  return (
    <AuthCard title={t("auth.reset.title")}>
      <Suspense><Form /></Suspense>
    </AuthCard>
  );
}
