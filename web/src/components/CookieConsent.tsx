"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslate } from "@tolgee/react";
import { useEffect, useState } from "react";
import { isEmbedPath, OPEN_CONSENT_EVENT, readConsent, saveConsent, type ConsentChoice } from "@/lib/consent";

// Analytics only exists when a GTM container is configured; without it there is nothing to consent to.
const ANALYTICS_CONFIGURED = !!process.env.NEXT_PUBLIC_GTM_ID;

/** Cookie banner: shown until the visitor accepts or rejects analytics cookies; reopened by openConsentBanner(). */
export default function CookieConsent() {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);
  const embedded = isEmbedPath(usePathname());

  useEffect(() => {
    if (!ANALYTICS_CONFIGURED || embedded) return;
    if (!readConsent()) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, [embedded]);

  if (!open || embedded) return null;

  const choose = (c: ConsentChoice) => {
    saveConsent(c);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-labelledby="cookie-consent-title"
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:flex-row sm:items-center">
        <div className="flex-1 text-sm text-slate-700">
          <p id="cookie-consent-title" className="font-semibold text-slate-900">{t("cookies.title")}</p>
          <p className="mt-1">
            {t("cookies.text")}{" "}
            <Link href="/privacy#cookies" className="font-medium text-indigo-700 underline hover:text-indigo-900">
              {t("cookies.learnMore")}
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("denied")}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t("cookies.reject")}
          </button>
          <button
            type="button"
            onClick={() => choose("granted")}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {t("cookies.accept")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Link-styled button that reopens the banner (footer, privacy page). */
export function CookiePreferencesButton({ className = "" }: { className?: string }) {
  const { t } = useTranslate();
  if (!ANALYTICS_CONFIGURED) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))} className={className}>
      {t("cookies.preferences")}
    </button>
  );
}
