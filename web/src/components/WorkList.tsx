"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslate } from "@tolgee/react";
import { categoryLabel, instrumentLabel, type TFn } from "@/i18n/labels";
import type { Part, WorkItem, WorksPage } from "@/lib/types";
import { markOpenedFromList } from "@/lib/nav";
import FavoriteButton from "./FavoriteButton";

const ICON = { pdf: "📄", image: "🖼️", text: "📝", drive: "🗂️", site: "🔗" } as const;
const partLabel = (t: TFn, p: Part) => [instrumentLabel(t, p.instrument_key ?? p.instrument) ?? t("instrument.fullScoreShort"), p.part].filter(Boolean).join(" ");

type Props = {
  orchestraId: string;
  pages: WorksPage[] | undefined;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetching: boolean;
  fetchNextPage: () => void;
};

// Lista de obras paginada: carrega a próxima página ao chegar no fim da lista.
export default function WorkList({ orchestraId, pages, hasNextPage, isFetchingNextPage, isFetching, fetchNextPage }: Props) {
  const { t } = useTranslate();
  const sentinel = useRef<HTMLDivElement>(null);
  const works = pages?.flatMap((p) => p.works) ?? [];
  const total = pages?.[0]?.total ?? 0;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting && !isFetchingNextPage) fetchNextPage(); }, { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (!pages) return <p className="card p-6 text-center text-sm text-slate-500">{t("common.loading")}</p>;
  if (!works.length) return <p className="card p-6 text-center text-sm text-slate-500">{t("works.empty")}</p>;

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">
        {t("works.summary", { total, fuzzy: String(!!pages[0]?.fuzzy), shown: works.length })}
      </p>
      <ul className={`card divide-y divide-slate-100 p-0 ${isFetching && !isFetchingNextPage ? "opacity-70" : ""}`}>
        {works.map((w) => <WorkRow key={w.work_key} w={w} orchestraId={orchestraId} />)}
      </ul>
      <div ref={sentinel} />
      {hasNextPage && (
        <button className="btn-ghost w-full" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
          {isFetchingNextPage ? t("common.loading") : t("works.loadMore")}
        </button>
      )}
    </div>
  );
}

function WorkRow({ w, orchestraId }: { w: WorkItem; orchestraId: string }) {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);
  const list = useSearchParams().toString();
  const main = w.recommended ?? w.parts[0];
  const others = w.parts.filter((p) => p.id !== main.id);
  const shown = open ? others : others.slice(0, 6);
  // leva os filtros da lista junto, para o "Voltar" da partitura restaurá-los
  const href = (p: Part) => `/orchestras/${orchestraId}/scores/${p.id}${list ? `?list=${encodeURIComponent(list)}` : "?list="}`;

  return (
    <li className="px-4 py-3">
      <Link href={href(main)} onClick={markOpenedFromList} className="flex items-center gap-3 hover:opacity-80">
        <span className="text-xl">{ICON[main.source_type] ?? "📄"}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{w.hymn_number ? `${w.hymn_number}. ` : ""}{w.title}</p>
          <p className="truncate text-xs text-slate-500">
            {[w.composer, partLabel(t, main), categoryLabel(t, w.category ?? "worship")].filter(Boolean).join(" · ")}
          </p>
          {main.snippet ? <p className="mt-1 line-clamp-2 text-xs text-slate-400">{main.snippet}</p> : null}
        </div>
        {w.recommended && <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">{t("works.yourInstrument")}</span>}
        <FavoriteButton scoreId={main.id} orchestraId={orchestraId} favorite={!!main.favorite} />
      </Link>
      {others.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 pl-9">
          {shown.map((p) => (
            <Link key={p.id} href={href(p)} onClick={markOpenedFromList} className="rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-600 hover:border-indigo-300 hover:text-indigo-700">
              {p.favorite ? "★ " : ""}{partLabel(t, p)}
            </Link>
          ))}
          {!open && others.length > shown.length && (
            <button onClick={() => setOpen(true)} className="rounded-full px-2 py-0.5 text-xs text-indigo-600">+{others.length - shown.length}</button>
          )}
        </div>
      )}
    </li>
  );
}
