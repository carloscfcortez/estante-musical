"use client";
import { useTolgee, useTranslate } from "@tolgee/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, LOCALES, type Locale } from "@/i18n/config";
import Flag from "./Flag";

// Language dropdown with flags. The choice is saved in a cookie (read by the server
// for the first render and by the API for e-mails) and applied right away.
export default function LanguageSwitcher({ className = "", align = "right" }: { className?: string; align?: "left" | "right" }) {
  const tolgee = useTolgee(["language"]);
  const { t } = useTranslate();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const current: Locale = isLocale(tolgee.getLanguage()) ? (tolgee.getLanguage() as Locale) : DEFAULT_LOCALE;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("touchstart", onDown); };
  }, [open]);

  async function choose(l: Locale) {
    setOpen(false);
    if (l === current) return;
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    await tolgee.changeLanguage(l);
    router.refresh(); // server-rendered bits (page title) follow the new language
  }

  const toggle = () => { setActive(LOCALES.indexOf(current)); setOpen((o) => !o); };

  return (
    <div ref={root} className={`relative inline-block text-sm ${className}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
        if (!open) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          setActive((a) => (a + (e.key === "ArrowDown" ? 1 : LOCALES.length - 1)) % LOCALES.length);
        }
        if (e.key === "Enter") { e.preventDefault(); choose(LOCALES[active]); }
      }}>
      <button type="button" onClick={toggle} aria-haspopup="listbox" aria-expanded={open} aria-label={t("language.label")}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
        <Flag locale={current} />
        <span>{t(`language.${current}`)}</span>
        <svg viewBox="0 0 20 20" width="16" height="16" className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul role="listbox" aria-label={t("language.label")}
          className={`absolute z-30 mt-1 min-w-full overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg ${align === "right" ? "right-0" : "left-0"}`}>
          {LOCALES.map((l, i) => (
            <li key={l} role="option" aria-selected={l === current}>
              <button type="button" onClick={() => choose(l)} onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center gap-2 whitespace-nowrap px-3 py-2 text-left ${i === active ? "bg-slate-100" : ""} ${l === current ? "font-medium text-indigo-700" : "text-slate-700"}`}>
                <Flag locale={l} />
                <span className="flex-1">{t(`language.${l}`)}</span>
                {l === current && <span aria-hidden className="text-indigo-600">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
