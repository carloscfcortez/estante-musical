"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslate } from "@tolgee/react";

export type HeroSlide = {
  id: string;
  badge: string;
  title: string;
  text: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  note?: string;
  visual: ReactNode;
};

const INTERVAL_MS = 7000;

/**
 * Hero banner with rotating slides (WAI-ARIA carousel pattern): auto-advances every
 * 7 s, pauses on hover/focus or with the pause button, and never auto-advances when
 * the user prefers reduced motion. Inactive slides are `inert` so they are skipped by
 * keyboard and screen readers.
 */
export default function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const { t } = useTranslate();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchX = useRef<number | null>(null);
  const total = slides.length;

  const go = useCallback((i: number) => setIndex(((i % total) + total) % total), [total]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReducedMotion(mq.matches); if (mq.matches) setPlaying(false); };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const rotating = playing && !hovered && !focused && !reducedMotion;
  useEffect(() => {
    if (!rotating) return;
    const id = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [rotating, index, go]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("landing.carousel.label")}
      className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false); }}
      onKeyDown={onKeyDown}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <div
        className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
        aria-live={rotating ? "off" : "polite"}
      >
        {slides.map((s, i) => {
          const active = i === index;
          const Title = i === 0 ? "h1" : "h2";
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={t("landing.carousel.slideLabel", { index: i + 1, total })}
              aria-hidden={!active}
              inert={!active}
              className="w-full shrink-0"
            >
              <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 md:grid-cols-2 md:pb-24 md:pt-20">
                <div>
                  <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-100">
                    {s.badge}
                  </span>
                  <Title className="mt-4 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">{s.title}</Title>
                  <p className="mt-5 text-lg text-slate-600">{s.text}</p>
                  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Link href={s.primary.href} className="btn-primary px-6 py-3 text-base">{s.primary.label}</Link>
                    {s.secondary && <a href={s.secondary.href} className="btn-ghost px-6 py-3 text-base">{s.secondary.label}</a>}
                  </div>
                  {s.note && <p className="mt-4 text-sm text-slate-500">{s.note}</p>}
                </div>
                {s.visual}
              </div>
            </div>
          );
        })}
      </div>

      <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-3">
        <button type="button" onClick={() => go(index - 1)} aria-label={t("landing.carousel.previous")} className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-700 shadow ring-1 ring-slate-200 hover:bg-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <div className="flex items-center gap-2">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(i)}
              aria-label={t("landing.carousel.goTo", { index: i + 1 })}
              aria-current={i === index ? "true" : undefined}
              className={`h-2.5 rounded-full transition-all ${i === index ? "w-7 bg-indigo-600" : "w-2.5 bg-slate-300 hover:bg-slate-400"}`}
            />
          ))}
        </div>
        <button type="button" onClick={() => go(index + 1)} aria-label={t("landing.carousel.next")} className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-700 shadow ring-1 ring-slate-200 hover:bg-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
        </button>
        {!reducedMotion && (
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={t(playing ? "landing.carousel.pause" : "landing.carousel.play")} className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-700 shadow ring-1 ring-slate-200 hover:bg-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
              {playing ? <path d="M7 5h3v14H7zM14 5h3v14h-3z" /> : <path d="M8 5v14l11-7z" />}
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
