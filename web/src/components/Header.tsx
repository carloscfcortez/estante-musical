"use client";
import Link from "next/link";
import { PRICING_ENABLED } from "@/lib/features";
import { signOutSession } from "@/lib/firebase-client";
import { useTranslate } from "@tolgee/react";
import { useMe } from "@/lib/queries";
import LanguageSwitcher from "./LanguageSwitcher";
import BrandMark from "@/components/BrandMark";
import HeartIcon from "@/components/site/HeartIcon";

export default function Header() {
  const { data: me } = useMe();
  const { t } = useTranslate();
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <BrandMark size={28} /> {t("common.appName")}
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {PRICING_ENABLED && <Link href="/pricing" className="text-slate-600 hover:text-slate-900">{t("landing.nav.pricing")}</Link>}
          <Link href="/donate" className="hidden items-center gap-1.5 rounded-full border border-rose-200 px-3 py-1 text-rose-700 hover:bg-rose-50 sm:inline-flex"><HeartIcon className="h-3.5 w-3.5 text-rose-500" />{t("common.supportProject")}</Link>
          <LanguageSwitcher />
          {me && (
            <>
              <Link href="/profile" className="flex items-center gap-2 text-slate-600 hover:text-slate-900">
                {me.image ? <img src={me.image} alt="" className="h-7 w-7 rounded-full" /> : null}
                <span className="hidden sm:inline">{me.name ?? me.email}</span>
              </Link>
              <button onClick={async () => { await signOutSession(); window.location.href = "/login"; }} className="text-slate-500 hover:text-slate-900">{t("common.signOut")}</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
