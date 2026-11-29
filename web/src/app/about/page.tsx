import Link from "next/link";
import PublicShell from "@/components/site/PublicShell";
import { getServerT } from "@/i18n/server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata("/about", "meta.aboutTitle", "meta.aboutDescription");
}

const sections = [
  { key: "about.s1", icon: "🎻" },
  { key: "about.s2", icon: "📚" },
  { key: "about.s3", icon: "⛪" },
  { key: "about.s4", icon: "🤝" },
];

export default async function AboutPage() {
  const t = await getServerT();
  return (
    <PublicShell>
      <section className="bg-gradient-to-b from-indigo-50 to-white">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{t("about.title")}</h1>
          <p className="mt-6 text-lg text-slate-600">{t("about.lead")}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-5xl gap-6 px-4 pb-16 sm:grid-cols-2">
        {sections.map((s) => (
          <section key={s.key} className="card p-6">
            <div className="text-3xl" aria-hidden>{s.icon}</div>
            <h2 className="mt-3 text-lg font-semibold text-slate-900">{t(`${s.key}.title`)}</h2>
            <p className="mt-2 text-slate-600">{t(`${s.key}.text`)}</p>
          </section>
        ))}
      </div>
      <div className="pb-20 text-center">
        <Link href="/signup" className="btn-primary px-8 py-3 text-base">{t("about.cta")}</Link>
      </div>
    </PublicShell>
  );
}
