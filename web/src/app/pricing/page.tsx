import Link from "next/link";
import { notFound } from "next/navigation";
import { PRICING_ENABLED } from "@/lib/features";
import PublicShell from "@/components/site/PublicShell";
import { getLocale, getServerT } from "@/i18n/server";
import { formatBytes, planLimits } from "@/lib/plans";
import { pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, PRO_PRICE } from "@/lib/site";

export async function generateMetadata() {
  return pageMetadata("/pricing", "meta.pricingTitle", "meta.pricingDescription");
}

function Feature({ children }: { children: React.ReactNode }) {
  return <li className="flex gap-2"><span className="text-indigo-600" aria-hidden>✓</span><span>{children}</span></li>;
}

// Limits come from lib/plans.ts (environment variables), so this page always matches what the API enforces.
export default async function PricingPage() {
  if (!PRICING_ENABLED) notFound();
  const t = await getServerT();
  const locale = await getLocale();
  const free = planLimits("free");
  const pro = planLimits("pro");
  return (
    <PublicShell>
      <section className="bg-gradient-to-b from-indigo-50 to-white">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{t("pricing.title")}</h1>
          <p className="mt-5 text-lg text-slate-600">{t("pricing.lead")}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-4xl gap-6 px-4 pb-10 md:grid-cols-2">
        <section className="card flex flex-col p-6">
          <h2 className="text-xl font-semibold text-slate-900">{t("plan.free")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("pricing.freeDesc")}</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">{t("pricing.freePrice")}</p>
          <ul className="mt-6 flex-1 space-y-2 text-sm text-slate-700">
            <Feature>{t("pricing.allFeatures")}</Feature>
            {free.maxOwnedOrchestras > 0 && <Feature>{t("pricing.orchestras", { max: free.maxOwnedOrchestras })}</Feature>}
            <Feature>{free.maxMembers ? t("pricing.members", { max: free.maxMembers }) : t("pricing.membersUnlimited")}</Feature>
            <Feature>{free.maxStorageBytes ? t("pricing.storage", { size: formatBytes(free.maxStorageBytes, locale) }) : t("pricing.storageUnlimited")}</Feature>
            <Feature>{t("pricing.links")}</Feature>
          </ul>
          <Link href="/signup" className="btn-ghost mt-6 justify-center">{t("pricing.startFree")}</Link>
        </section>
        <section className="card flex flex-col border-2 border-indigo-500 p-6">
          <h2 className="text-xl font-semibold text-indigo-700">{t("plan.pro")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("pricing.proDesc")}</p>
          <p className="mt-4 text-4xl font-bold text-slate-900">
            {PRO_PRICE || t("pricing.priceSoon")}
            {PRO_PRICE && <span className="text-base font-normal text-slate-500"> {t("pricing.perMonth")}</span>}
          </p>
          <ul className="mt-6 flex-1 space-y-2 text-sm text-slate-700">
            <Feature>{t("pricing.allFeatures")}</Feature>
            <Feature>{t("pricing.orchestrasUnlimited")}</Feature>
            <Feature>{pro.maxMembers ? t("pricing.members", { max: pro.maxMembers }) : t("pricing.membersUnlimited")}</Feature>
            <Feature>{pro.maxStorageBytes ? t("pricing.storage", { size: formatBytes(pro.maxStorageBytes, locale) }) : t("pricing.storageUnlimited")}</Feature>
            <Feature>{t("pricing.links")}</Feature>
          </ul>
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Estante Musical Pro")}`} className="btn-primary mt-6 justify-center">{t("pricing.getPro")}</a>
          <p className="mt-2 text-center text-xs text-slate-500">{t("pricing.proHow")}</p>
        </section>
      </div>
      <p className="mx-auto max-w-4xl px-4 text-center text-sm text-slate-500">{t("pricing.founders")}</p>
      <section className="mx-auto my-16 max-w-3xl px-4">
        <div className="card flex flex-col items-center gap-4 bg-rose-50/50 p-8 text-center">
          <h2 className="text-2xl font-semibold text-slate-900">{t("pricing.donateTitle")}</h2>
          <p className="text-slate-600">{t("pricing.donateText")}</p>
          <Link href="/donate" className="btn-primary bg-rose-600 px-6 py-3 hover:bg-rose-700">♥ {t("pricing.donateCta")}</Link>
        </div>
      </section>
    </PublicShell>
  );
}
