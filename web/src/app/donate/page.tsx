import PublicShell from "@/components/site/PublicShell";
import { getServerT } from "@/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, DONATION_URL, PIX_KEY } from "@/lib/site";
import CopyButton from "./CopyButton";

export async function generateMetadata() {
  return pageMetadata("/donate", "meta.donateTitle", "meta.donateDescription");
}

// Donation options come from NEXT_PUBLIC_PIX_KEY and NEXT_PUBLIC_DONATION_URL (lib/site.ts).
export default async function DonatePage() {
  const t = await getServerT();
  return (
    <PublicShell>
      <section className="bg-gradient-to-b from-rose-50 to-white">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <div className="text-5xl text-rose-500" aria-hidden>♥</div>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{t("donate.title")}</h1>
          <p className="mt-5 text-lg text-slate-600">{t("donate.lead")}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-3xl gap-6 px-4 pb-10 sm:grid-cols-2">
        {PIX_KEY && (
          <section className="card space-y-3 p-6">
            <h2 className="text-lg font-semibold text-slate-900">{t("donate.pixTitle")}</h2>
            <p className="label">{t("donate.pixKey")}</p>
            <p className="break-all rounded-lg bg-slate-50 px-3 py-2 font-mono text-sm">{PIX_KEY}</p>
            <CopyButton value={PIX_KEY} />
          </section>
        )}
        {DONATION_URL && (
          <section className="card flex flex-col gap-3 p-6">
            <h2 className="text-lg font-semibold text-slate-900">{t("donate.linkTitle")}</h2>
            <p className="flex-1 text-sm text-slate-600">{t("donate.linkText")}</p>
            <a href={DONATION_URL} target="_blank" rel="noopener noreferrer" className="btn-primary justify-center bg-rose-600 hover:bg-rose-700">♥ {t("donate.linkCta")}</a>
          </section>
        )}
        {!PIX_KEY && !DONATION_URL && (
          <p className="card p-6 text-slate-600 sm:col-span-2">
            {t("donate.soon", { email: CONTACT_EMAIL })}
          </p>
        )}
      </div>
      <section className="mx-auto max-w-3xl px-4 pb-20">
        <h2 className="text-lg font-semibold text-slate-900">{t("donate.where")}</h2>
        <ul className="mt-4 space-y-2 text-slate-700">
          {["w1", "w2", "w3"].map((k) => <li key={k} className="flex gap-2"><span className="text-rose-500" aria-hidden>♥</span>{t(`donate.${k}`)}</li>)}
        </ul>
        <p className="mt-8 text-slate-600">{t("donate.thanks")}</p>
      </section>
    </PublicShell>
  );
}
