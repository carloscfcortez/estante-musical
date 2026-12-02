import { getLocale, getServerT } from "@/i18n/server";
import { LEGAL_IS_DRAFT, LEGAL_UPDATED_AT } from "@/lib/site";
import { CookiePreferencesButton } from "@/components/CookieConsent";
import PublicShell from "./PublicShell";

/**
 * Terms / privacy page: keys `${ns}.title`, `${ns}.intro` and `${ns}.s1..sN.{title,text}`.
 * `cookiesSection` (e.g. "privacy.s5") gets the #cookies anchor and the "Cookie preferences" button.
 */
export default async function LegalPage({ ns, sections, cookiesSection }: { ns: "terms" | "privacy"; sections: number; cookiesSection?: string }) {
  const t = await getServerT();
  const locale = await getLocale();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(LEGAL_UPDATED_AT));
  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">{t(`${ns}.title`)}</h1>
        <p className="mt-2 text-sm text-slate-500">{t("site.lastUpdated", { date })}</p>
        {LEGAL_IS_DRAFT && (
          <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{t("site.draftNotice")}</p>
        )}
        <p className="mt-8 text-lg text-slate-700">{t(`${ns}.intro`)}</p>
        {Array.from({ length: sections }, (_, i) => `${ns}.s${i + 1}`).map((k) => (
          <section key={k} id={k === cookiesSection ? "cookies" : undefined} className="mt-10 scroll-mt-24">
            <h2 className="text-xl font-semibold text-slate-900">{t(`${k}.title`)}</h2>
            <p className="mt-3 leading-relaxed text-slate-700">{t(`${k}.text`)}</p>
            {k === cookiesSection && (
              <CookiePreferencesButton className="mt-3 text-sm font-medium text-indigo-700 underline hover:text-indigo-900" />
            )}
          </section>
        ))}
      </article>
    </PublicShell>
  );
}
