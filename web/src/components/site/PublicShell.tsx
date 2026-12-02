"use client";
import Link from "next/link";
import { PRICING_ENABLED } from "@/lib/features";
import { useTranslate } from "@tolgee/react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import SiteFooter from "./SiteFooter";
import SiteLogo from "./SiteLogo";

/** Header + footer for the public pages (about, contact, terms, privacy). */
export default function PublicShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslate();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <SiteLogo className="text-slate-900" />
          <div className="flex items-center gap-2 text-sm sm:gap-4">
            {PRICING_ENABLED && <Link href="/pricing" className="px-2 text-slate-600 hover:text-slate-900">{t("landing.nav.pricing")}</Link>}
            <LanguageSwitcher className="hidden sm:block" />
            <Link href="/login" className="btn-primary">{t("landing.nav.login")}</Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
