"use client";
import Link from "next/link";
import { useTranslate } from "@tolgee/react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { CookiePreferencesButton } from "@/components/CookieConsent";
import { PRICING_ENABLED } from "@/lib/features";
import { CONTACT_EMAIL } from "@/lib/site";
import { IosBetaFooter } from "./IosBeta";
import SiteLogo from "./SiteLogo";
import HeartIcon from "./HeartIcon";

const columns = [
  {
    title: "site.footer.product",
    links: [
      { href: "/#recursos", label: "site.footer.features" },
      { href: "/#como-funciona", label: "site.footer.howItWorks" },
      { href: "/#perguntas", label: "site.footer.faq" },
      ...(PRICING_ENABLED ? [{ href: "/pricing", label: "site.footer.pricing" }] : []),
      { href: "/signup", label: "site.footer.signup" },
      { href: "/login", label: "site.footer.login" },
    ],
  },
  {
    title: "site.footer.project",
    links: [
      { href: "/about", label: "site.footer.aboutLink" },
      { href: "/contact", label: "site.footer.contact" },
      { href: "/donate", label: "site.footer.donate" },
    ],
  },
  {
    title: "site.footer.legal",
    links: [
      { href: "/terms", label: "site.footer.terms" },
      { href: "/privacy", label: "site.footer.privacy" },
      { href: "/sitemap.xml", label: "site.footer.sitemap" },
    ],
  },
] as const;

export default function SiteFooter() {
  const { t } = useTranslate();
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <SiteLogo className="text-slate-900" />
          <p className="max-w-sm text-sm text-slate-600">{t("site.footer.about")}</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="block text-sm font-medium text-indigo-700 hover:text-indigo-900">{CONTACT_EMAIL}</a>
          <IosBetaFooter />
          <div>
            <LanguageSwitcher />
          </div>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={t(c.title)}>
            <h2 className="text-sm font-semibold text-slate-900">{t(c.title)}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {c.links.map((l) => (
                <li key={l.href}>
                  {l.href.endsWith(".xml") ? (
                    <a href={l.href} className="text-slate-600 hover:text-slate-900">{t(l.label)}</a>
                  ) : l.href === "/donate" ? (
                    <Link href={l.href} className="inline-flex items-center gap-1.5 text-rose-700 hover:text-rose-900">
                      <HeartIcon className="h-4 w-4 text-rose-500" />
                      {t(l.label)}
                    </Link>
                  ) : (
                    <Link href={l.href} className="text-slate-600 hover:text-slate-900">{t(l.label)}</Link>
                  )}
                </li>
              ))}
              {c.title === "site.footer.legal" && (
                <li>
                  <CookiePreferencesButton className="text-left text-slate-600 hover:text-slate-900" />
                </li>
              )}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row">
          <p>{t("site.footer.rights", { year: new Date().getFullYear() })}</p>
          <p>{t("site.footer.madeFor")}</p>
        </div>
      </div>
    </footer>
  );
}
