"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useTranslate } from "@tolgee/react";
import { appInviteUrl, setPendingInvite } from "@/lib/inviteLink";

// Shown to logged-out visitors of an invite link. The code is remembered, so after
// login or signup the dashboard joins the orchestra on its own.
export default function JoinInvite({ code, name }: { code: string; name: string }) {
  const { t } = useTranslate();
  useEffect(() => { setPendingInvite(code); }, [code]);
  return (
    <main className="mx-auto max-w-md p-6">
      <div className="card space-y-4 text-center">
        <h1 className="text-xl font-semibold">{t("join.title", { name })}</h1>
        <p className="text-sm text-slate-600">{t("join.subtitle")}</p>
        <div className="flex flex-col gap-2">
          <Link href="/signup" className="btn-primary">{t("join.signup")}</Link>
          <Link href="/login" className="btn-ghost">{t("join.login")}</Link>
        </div>
        <a href={appInviteUrl(code)} className="block text-sm text-indigo-600 hover:underline">{t("join.openApp")}</a>
      </div>
    </main>
  );
}
