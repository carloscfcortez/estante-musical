"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslate } from "@tolgee/react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { PRICING_ENABLED } from "@/lib/features";
import SiteLogo from "./SiteLogo";

type NavLink = { href: string; label: string };

/** Header for the public pages (landing, about, contact, terms, privacy...). */
export default function SiteHeader() {
  const { t } = useTranslate();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the mobile menu when the route changes or Escape is pressed.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const links: NavLink[] = [
    { href: "/#recursos", label: "landing.nav.features" },
    { href: "/#como-funciona", label: "landing.nav.howItWorks" },
    { href: "/about", label: "landing.nav.about" },
    { href: "/contact", label: "landing.nav.contact" },
    ...(PRICING_ENABLED ? [{ href: "/pricing", label: "landing.nav.pricing" }] : []),
  ];
  const isCurrent = (href: string) => !href.includes("#") && pathname === href;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <nav aria-label={t("landing.nav.menu")} className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
        <SiteLogo className="text-slate-900" />
        <ul className="hidden items-center gap-1 text-sm md:flex lg:gap-3">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={isCurrent(l.href) ? "page" : undefined}
                className={`rounded-md px-2 py-1 hover:text-slate-900 ${isCurrent(l.href) ? "font-medium text-slate-900" : "text-slate-600"}`}
              >
                {t(l.label)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 text-sm">
          <div className="hidden sm:block"><LanguageSwitcher /></div>
          <Link href="/login" className="btn-primary whitespace-nowrap">{t("landing.nav.login")}</Link>
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-md text-slate-700 hover:bg-slate-100 md:hidden"
            aria-expanded={open}
            aria-controls="site-mobile-menu"
            aria-label={t(open ? "landing.nav.closeMenu" : "landing.nav.openMenu")}
            onClick={() => setOpen((o) => !o)}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </nav>
      {open && (
        <div id="site-mobile-menu" className="border-t border-slate-200 bg-white md:hidden">
          <ul className="mx-auto max-w-6xl space-y-1 px-4 py-3 text-base">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={isCurrent(l.href) ? "page" : undefined}
                  className="block rounded-md px-2 py-2 text-slate-700 hover:bg-slate-50"
                >
                  {t(l.label)}
                </Link>
              </li>
            ))}
            <li className="px-2 pt-2 sm:hidden"><LanguageSwitcher align="left" /></li>
          </ul>
        </div>
      )}
    </header>
  );
}
