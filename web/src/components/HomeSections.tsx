"use client";
import Link from "next/link";
import { useState } from "react";
import { useTranslate } from "@tolgee/react";
import { useHome } from "@/lib/queries";
import { instrumentLabel } from "@/i18n/labels";
import type { HomeScore } from "@/lib/types";

// Topo da tela inicial: abertas recentemente, favoritas e coleções do usuário.
export default function HomeSections({ manyOrchestras }: { manyOrchestras: boolean }) {
  const { t } = useTranslate();
  const { data } = useHome();
  const [allFav, setAllFav] = useState(false);
  if (!data) return null;
  const { recent, favorites, collections } = data;
  if (!recent.length && !favorites.length && !collections.length)
    return <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">{t("dashboard.homeEmpty")}</p>;

  const title = (s: HomeScore) => `${s.hymn_number ? `${s.hymn_number}. ` : ""}${s.title}`;
  const sub = (s: HomeScore) => [instrumentLabel(t, s.instrument) ?? t("instrument.fullScoreShort"), manyOrchestras ? s.orchestra_name : null].filter(Boolean).join(" · ");
  const href = (s: HomeScore) => `/orchestras/${s.orchestra_id}/scores/${s.id}`;
  const favShown = allFav ? favorites : favorites.slice(0, 6);

  return (
    <div className="space-y-6">
      {recent.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">{t("dashboard.recent")}</h2>
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:thin]">
            {recent.map((s) => (
              <Link key={s.id} href={href(s)} className="card w-48 shrink-0 snap-start space-y-1 hover:border-indigo-300">
                <span className="inline-block rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-600">{s.source_type}</span>
                <p className="line-clamp-2 text-sm font-medium">{title(s)}</p>
                <p className="truncate text-xs text-slate-500">{sub(s)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {favorites.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">★ {t("dashboard.favorites")}</h2>
            {favorites.length > 6 && <button className="text-sm text-indigo-600" onClick={() => setAllFav((v) => !v)}>{allFav ? t("dashboard.showLess") : `${t("dashboard.seeAll")} (${favorites.length})`}</button>}
          </div>
          <ul className="card grid gap-x-6 divide-y divide-slate-100 p-0 sm:grid-cols-2 sm:divide-y-0">
            {favShown.map((s) => (
              <li key={s.id}>
                <Link href={href(s)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
                  <span className="text-amber-400">★</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{title(s)}</span>
                    <span className="block truncate text-xs text-slate-500">{sub(s)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {collections.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">{t("dashboard.collections")}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {collections.map((c) => (
              <Link key={c.id} href={`/orchestras/${c.orchestra_id}?collection=${c.id}`} className="card space-y-1 hover:border-indigo-300">
                <p className="truncate text-sm font-medium">{c.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {t("collections.count", { count: c.score_count })} · {c.shared ? t("collections.shared") : t("collections.personal")}
                </p>
                {manyOrchestras && <p className="truncate text-xs text-slate-400">{c.orchestra_name}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
