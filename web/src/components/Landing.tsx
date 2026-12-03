"use client";
import Link from "next/link";
import { useTranslate } from "@tolgee/react";
import SiteFooter from "./site/SiteFooter";
import SiteHeader from "./site/SiteHeader";
import HeroCarousel, { type HeroSlide } from "./site/HeroCarousel";
import { IosBetaSection } from "./site/IosBeta";

// Landing pública do Estante Musical (mostrada em "/" para quem não está logado).
// "Entrar" leva para /login; os botões de começar levam para /signup.

const features = [
  { icon: "📚", id: "repertoire" },
  { icon: "🔎", id: "search" },
  { icon: "🔄", id: "sources" },
  { icon: "👥", id: "orchestra" },
  { icon: "📖", id: "viewer" },
  { icon: "🔐", id: "access" },
] as const;
const steps = ["s1", "s2", "s3"] as const;
const faq = ["1", "2", "3", "4"] as const;

function AppPreview() {
  const { t } = useTranslate();
  const rows = [
    { t: t("landing.preview.row1"), p: t("landing.preview.violin2"), hit: true },
    { t: t("landing.preview.row1"), p: t("landing.preview.fullScore") },
    { t: t("landing.preview.row1"), p: t("landing.preview.trumpet") },
    { t: t("landing.preview.row2"), p: t("landing.preview.violin2") },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden>
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-indigo-200 via-sky-100 to-amber-100 blur-2xl" />
      <div className="card space-y-3 p-5 shadow-xl">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-700">{t("landing.preview.orchestra")}</span>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700">{t("landing.preview.badge")}</span>
        </div>
        <div className="input flex items-center gap-2 text-slate-500">🔎 <span className="text-slate-900">{t("landing.preview.query")}</span></div>
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li
              key={i}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                r.hit ? "border-indigo-300 bg-indigo-50" : "border-slate-200"
              }`}
            >
              <span className="truncate">
                <span className="mr-2">📄</span>
                {r.t}
              </span>
              <span className={`ml-2 shrink-0 text-xs ${r.hit ? "font-medium text-indigo-700" : "text-slate-500"}`}>{r.p}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-slate-400">{t("landing.preview.footer")}</p>
      </div>
    </div>
  );
}

function ScorePreview() {
  const { t } = useTranslate();
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden>
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-amber-100 via-rose-50 to-indigo-100 blur-2xl" />
      <div className="card overflow-hidden shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-xs">
          <span className="font-medium text-slate-700">{t("landing.preview.row1")}</span>
          <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-medium text-white">{t("landing.preview.violin2")}</span>
        </div>
        <div className="space-y-5 bg-[#fffdf7] px-6 py-6">
          {[0, 1, 2, 3].map((line) => (
            <div key={line} className="relative h-10">
              {[0, 1, 2, 3, 4].map((l) => <div key={l} className="absolute inset-x-0 h-px bg-slate-300" style={{ top: `${l * 25}%` }} />)}
              {[12, 26, 38, 52, 64, 78, 90].map((x, n) => (
                <span key={x} className="absolute h-2.5 w-3 -rotate-12 rounded-full bg-slate-800" style={{ left: `${x}%`, top: `${((n * 3 + line * 2) % 7) * 12}%` }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function OrchestraPreview() {
  const { t } = useTranslate();
  const members = [
    { icon: "🎼", label: t("landing.carousel.members.m1") },
    { icon: "🎻", label: t("landing.carousel.members.m2") },
    { icon: "🎺", label: t("landing.carousel.members.m3") },
    { icon: "🎷", label: t("landing.carousel.members.m4") },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden>
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-emerald-100 via-sky-100 to-indigo-200 blur-2xl" />
      <div className="card space-y-4 p-5 shadow-xl">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-800">{t("landing.carousel.members.title")}</span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">{t("landing.carousel.members.code")}</span>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {members.map((m) => (
            <li key={m.label} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
              <span className="text-lg">{m.icon}</span>{m.label}
            </li>
          ))}
        </ul>
        <p className="text-xs text-emerald-700">{t("landing.carousel.members.joined")}</p>
      </div>
    </div>
  );
}

export default function Landing() {
  const { t } = useTranslate();
  const slides: HeroSlide[] = [
    {
      id: "store",
      badge: t("landing.hero.badge"),
      title: t("landing.hero.title"),
      text: t("landing.hero.text"),
      primary: { href: "/signup", label: t("landing.hero.start") },
      secondary: { href: "#como-funciona", label: t("landing.hero.seeHow") },
      note: t("landing.hero.note"),
      visual: <AppPreview />,
    },
    {
      id: "instrument",
      badge: t("landing.carousel.s2.badge"),
      title: t("landing.carousel.s2.title"),
      text: t("landing.carousel.s2.text"),
      primary: { href: "/signup", label: t("landing.hero.start") },
      secondary: { href: "#recursos", label: t("landing.carousel.s2.cta") },
      visual: <ScorePreview />,
    },
    {
      id: "orchestra",
      badge: t("landing.carousel.s3.badge"),
      title: t("landing.carousel.s3.title"),
      text: t("landing.carousel.s3.text"),
      primary: { href: "/signup", label: t("landing.carousel.s3.cta") },
      secondary: { href: "#como-funciona", label: t("landing.hero.seeHow") },
      visual: <OrchestraPreview />,
    },
  ];
  return (
    <div className="bg-white">
      <SiteHeader />

      <main>
        <HeroCarousel slides={slides} />

        {/* Problema */}
        <section className="border-y border-slate-100 bg-slate-50">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 text-center sm:grid-cols-3">
            {[1, 2, 3].map((n) => [t(`landing.problems.q${n}`), t(`landing.problems.a${n}`)]).map(([q, a]) => (
              <div key={q}>
                <p className="font-medium text-slate-800">{q}</p>
                <p className="mt-1 text-sm text-slate-500">{a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Recursos */}
        <section id="recursos" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">{t("landing.features.title")}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
            {t("landing.features.subtitle")}
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.id} className="card p-6">
                <div className="text-3xl">{f.icon}</div>
                <h3 className="mt-3 font-semibold text-slate-900">{t(`landing.features.${f.id}.title`)}</h3>
                <p className="mt-2 text-sm text-slate-600">{t(`landing.features.${f.id}.text`)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Fontes automáticas */}
        <section className="bg-indigo-950 text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">{t("landing.autoSources.title")}</h2>
              <p className="mt-4 text-indigo-100">
                {t("landing.autoSources.text")}
              </p>
              <ul className="mt-6 space-y-2 text-sm text-indigo-100">
                <li>{t("landing.autoSources.point1")}</li>
                <li>{t("landing.autoSources.point2")}</li>
                <li>{t("landing.autoSources.point3")}</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 font-mono text-sm">
              <p className="text-indigo-300">{t("landing.autoSources.newSource")}</p>
              <p className="mt-2 truncate text-white">sites.google.com/view/hinos-da-harpa</p>
              <div className="mt-4 space-y-1 text-indigo-200">
                <p>{t("landing.autoSources.hymnsFound")}</p>
                <p>{t("landing.autoSources.pdfsIndexed")}</p>
                <p>{t("landing.autoSources.instrumentsFound")}</p>
              </div>
              <p className="mt-4 text-emerald-300">{t("landing.autoSources.synced")}</p>
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">{t("landing.steps.title")}</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s} className="card p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-600 font-semibold text-white">{i + 1}</span>
                <h3 className="mt-4 font-semibold text-slate-900">{t(`landing.steps.${s}.title`)}</h3>
                <p className="mt-2 text-sm text-slate-600">{t(`landing.steps.${s}.text`)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Perguntas */}
        <section id="perguntas" className="scroll-mt-20 border-t border-slate-100 bg-slate-50">
          <div className="mx-auto max-w-3xl px-4 py-20">
            <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">{t("landing.faq.title")}</h2>
            <div className="mt-10 space-y-3">
              {faq.map((f) => (
                <details key={f} className="card group p-5">
                  <summary className="cursor-pointer list-none font-medium text-slate-900">
                    <span className="flex items-center justify-between gap-4">
                      {t(`landing.faq.q${f}`)}
                      <span className="text-slate-400 transition group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm text-slate-600">{t(`landing.faq.a${f}`)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <IosBetaSection />

        {/* Entrar */}
        <section id="get-started" className="scroll-mt-20 px-4 py-20">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">{t("landing.cta.title")}</h2>
            <p className="mt-4 text-slate-600">
              {t("landing.cta.text")}
            </p>
            <Link href="/signup" className="btn-primary mt-8 px-8 py-3 text-base">{t("landing.cta.button")}</Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
