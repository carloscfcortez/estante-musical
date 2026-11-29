import PublicShell from "@/components/site/PublicShell";
import { getServerT } from "@/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL } from "@/lib/site";

export async function generateMetadata() {
  return pageMetadata("/contact", "meta.contactTitle", "meta.contactDescription");
}

export default async function ContactPage() {
  const t = await getServerT();
  const topics = ["topic1", "topic2", "topic3", "topic4", "topic5"];
  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl px-4 py-20">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">{t("contact.title")}</h1>
        <p className="mt-4 text-lg text-slate-600">{t("contact.lead")}</p>
        <div className="card mt-10 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="label">{t("contact.emailLabel")}</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-xl font-semibold text-indigo-700 hover:text-indigo-900">{CONTACT_EMAIL}</a>
            <p className="mt-1 text-sm text-slate-500">{t("contact.response")}</p>
          </div>
          <a href={`mailto:${CONTACT_EMAIL}`} className="btn-primary px-6 py-3">{t("contact.write")}</a>
        </div>
        <h2 className="mt-12 text-lg font-semibold text-slate-900">{t("contact.topics")}</h2>
        <ul className="mt-4 space-y-2 text-slate-700">
          {topics.map((k) => (
            <li key={k} className="flex gap-2"><span className="text-indigo-600">✓</span>{t(`contact.${k}`)}</li>
          ))}
        </ul>
      </div>
    </PublicShell>
  );
}
