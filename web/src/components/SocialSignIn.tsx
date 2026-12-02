"use client";
import { useTranslate } from "@tolgee/react";
import { appleEnabled, signInWithApple, signInWithGoogle } from "@/lib/firebase-client";
import { errorMessage } from "@/lib/http";
import AppleButton from "./AppleButton";
import GoogleButton from "./GoogleButton";

// Google and Apple buttons shared by the login and sign-up pages.
export default function SocialSignIn({ mode, busy, setBusy, setErr }: {
  mode: "login" | "signup"; busy: boolean; setBusy: (b: boolean) => void; setErr: (e: string | null) => void;
}) {
  const { t } = useTranslate();
  const run = async (fn: () => Promise<void>) => {
    setErr(null); setBusy(true);
    try { await fn(); window.location.href = "/"; }
    catch (e) { setErr((await errorMessage(e, t)) || null); setBusy(false); }
  };
  return (
    <>
      <GoogleButton label={t(`auth.${mode}.withGoogle`)} disabled={busy} onClick={() => run(signInWithGoogle)} />
      {appleEnabled && <AppleButton label={t(`auth.${mode}.withApple`)} disabled={busy} onClick={() => run(signInWithApple)} />}
      <div className="flex items-center gap-3 text-xs text-slate-400"><hr className="flex-1" />{t("common.or")}<hr className="flex-1" /></div>
    </>
  );
}
