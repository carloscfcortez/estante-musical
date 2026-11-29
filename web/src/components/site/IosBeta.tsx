"use client";
import { useTranslate } from "@tolgee/react";
import { CONTACT_EMAIL, TESTFLIGHT_URL, WHATSAPP_NUMBER } from "@/lib/site";

/** Where "request access" goes: public TestFlight link, else WhatsApp message, else e-mail to the contact address. */
function useBetaLink() {
  const { t } = useTranslate();
  if (TESTFLIGHT_URL) return { href: TESTFLIGHT_URL, label: t("site.iosBeta.join"), external: true };
  if (WHATSAPP_NUMBER) {
    const text = encodeURIComponent(t("site.iosBeta.whatsappMessage"));
    return { href: `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`, label: t("site.iosBeta.request"), external: true };
  }
  const q = new URLSearchParams({ subject: t("site.iosBeta.emailSubject"), body: t("site.iosBeta.emailBody") });
  // URLSearchParams encodes spaces as "+", which mail apps show literally.
  return { href: `mailto:${CONTACT_EMAIL}?${q.toString().replace(/\+/g, "%20")}`, label: t("site.iosBeta.request"), external: false };
}

function PhoneIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={className} aria-hidden>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" strokeLinecap="round" />
    </svg>
  );
}

export function BetaBadge({ className = "" }: { className?: string }) {
  const { t } = useTranslate();
  return (
    <span className={`inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-800 ${className}`}>
      {t("site.iosBeta.badge")}
    </span>
  );
}

/** Landing section: iOS app in testing + request access. */
export function IosBetaSection() {
  const { t } = useTranslate();
  const link = useBetaLink();
  const steps = TESTFLIGHT_URL ? ["stepLink1", "stepLink2"] : ["step1", "step2", "step3"];
  return (
    <section id="app-ios" className="scroll-mt-20 px-4 py-20">
      <div className="mx-auto grid max-w-5xl items-center gap-10 rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-900 p-8 text-white sm:p-12 md:grid-cols-[1fr_auto]">
        <div>
          <div className="flex items-center gap-3">
            <PhoneIcon className="h-7 w-7 text-indigo-200" />
            <BetaBadge />
          </div>
          <h2 className="mt-4 text-3xl font-bold tracking-tight">{t("site.iosBeta.title")}</h2>
          <p className="mt-3 max-w-xl text-indigo-100">{t("site.iosBeta.text")}</p>
          <ol className="mt-6 space-y-2 text-sm text-indigo-100">
            {steps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-semibold">{i + 1}</span>
                {t(`site.iosBeta.${s}`)}
              </li>
            ))}
          </ol>
          <p className="mt-6 text-xs text-indigo-200">{t("site.iosBeta.android")}</p>
        </div>
        <a
          href={link.href}
          {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-4 text-base font-semibold text-slate-900 shadow-lg transition hover:bg-indigo-50"
        >
          <PhoneIcon className="h-5 w-5" />
          {link.label}
        </a>
      </div>
    </section>
  );
}

/** Footer block: small "iPhone app · Beta" card. */
export function IosBetaFooter() {
  const { t } = useTranslate();
  const link = useBetaLink();
  return (
    <a
      href={link.href}
      {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex items-center gap-3 rounded-xl bg-slate-900 px-4 py-2.5 text-white transition hover:bg-slate-800"
    >
      <PhoneIcon className="h-6 w-6" />
      <span className="flex flex-col leading-tight">
        <span className="flex items-center gap-2 text-[11px] text-slate-300">
          {t("site.iosBeta.footerTitle")} <BetaBadge className="!px-1.5 !py-0 !text-[10px]" />
        </span>
        <span className="text-sm font-semibold">{link.label}</span>
      </span>
    </a>
  );
}
