"use client";
import Link from "next/link";
import { use, useDeferredValue, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import CollectionsManager from "@/components/CollectionsManager";
import AddScore from "@/components/AddScore";
import Modal from "@/components/Modal";
import ScrollTabs from "@/components/ScrollTabs";
import SourcesPanel from "@/components/SourcesPanel";
import WorkList from "@/components/WorkList";
import OrchestraSettings from "@/components/OrchestraSettings";
import RoleBadge from "@/components/RoleBadge";
import { useCollections, useNewInviteCode, useOrchestra, useScores } from "@/lib/queries";
import { INSTRUMENTS } from "@/lib/search/instruments";
import { useTranslate } from "@tolgee/react";
import { instrumentLabel } from "@/i18n/labels";
import { inviteUrl } from "@/lib/inviteLink";

export default function OrchestraPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useTranslate();
  const { data: o, error } = useOrchestra(id);
  // Busca e filtros ficam na URL (?q=&category=&source=&instrument=): ao voltar da partitura, a lista volta igual.
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [category, setCategory] = useState(sp.get("category") ?? "");
  const [source, setSource] = useState(sp.get("source") ?? "");
  const [instrument, setInstrument] = useState(sp.get("instrument") ?? "");
  const [favorites, setFavorites] = useState(sp.get("favorites") === "1");
  const [collection, setCollection] = useState(sp.get("collection") ?? "");
  const { data: collectionList } = useCollections(id);
  const dq = useDeferredValue(q);
  useEffect(() => {
    const t = setTimeout(() => {
      const next = new URLSearchParams();
      if (q.trim()) next.set("q", q.trim());
      if (category) next.set("category", category);
      if (source) next.set("source", source);
      if (instrument) next.set("instrument", instrument);
      if (favorites) next.set("favorites", "1");
      if (collection) next.set("collection", collection);
      const qs = next.toString();
      if (qs !== sp.toString()) router.replace(`/orchestras/${id}${qs ? `?${qs}` : ""}`, { scroll: false });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, category, source, instrument, favorites, collection]);
  const { data: scores, isFetching, hasNextPage, isFetchingNextPage, fetchNextPage } = useScores(id, { q: dq, category, source, instrument, favorites: favorites ? "1" : "", collection });
  const newCode = useNewInviteCode(id);
  const [tab, setTab] = useState<"scores" | "collections" | "sources" | "members" | "settings">(
    sp.get("tab") === "settings" ? "settings" : sp.get("tab") === "collections" ? "collections" : "scores");
  const [adding, setAdding] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const activeFilters = [category, source, instrument, collection].filter(Boolean).length + (favorites ? 1 : 0);
  const [linkCopied, setLinkCopied] = useState(false);

  if (error) return (<><Header /><p className="p-8 text-center text-slate-500">{t("orchestra.notFound")}</p></>);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link href="/" className="text-xs text-slate-500 hover:underline">{t("orchestra.backToList")}</Link>
            <h1 className="text-2xl font-semibold">{o?.name ?? "…"}</h1>
            {o?.description && <p className="text-sm text-slate-500">{o.description}</p>}
          </div>
          {o && (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-sm">
              {t("orchestra.inviteCode")} <b className="font-mono tracking-widest">{o.invite_code}</b>
              <button className="ml-2 text-xs text-indigo-600" onClick={() => navigator.clipboard?.writeText(o.invite_code)}>{t("common.copy")}</button>
              <button className="ml-2 text-xs text-indigo-600" onClick={() => { navigator.clipboard?.writeText(inviteUrl(o.invite_code)); setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2000); }}>{linkCopied ? t("orchestra.linkCopied") : t("orchestra.copyLink")}</button>
              {o.permissions.manageMembers && <button className="ml-2 text-xs text-slate-500" onClick={() => newCode.mutate()}>{t("common.newCode")}</button>}
            </div>
          )}
        </div>

        <ScrollTabs active={tab} onChange={setTab}
          tabs={(["scores", "collections", "sources", "members", "settings"] as const).map((k) => ({
            key: k, label: `${t(`orchestra.tabs.${k}`)}${k === "members" && o ? ` (${o.members.length})` : ""}`,
          }))} />

        {tab === "settings" && <OrchestraSettings id={id} />}

        {tab === "sources" && o && <SourcesPanel orchestraId={id} isAdmin={o.permissions.manageSources} />}

        {tab === "members" && o && (
          <ul className="card divide-y divide-slate-100 p-0">
            {o.members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                {m.image ? <img src={m.image} alt="" className="h-8 w-8 rounded-full" /> : <div className="h-8 w-8 rounded-full bg-slate-200" />}
                <div className="flex-1"><p className="text-sm font-medium">{m.name ?? m.email}</p><p className="text-xs text-slate-500">{instrumentLabel(t, m.instrument) ?? t("instrument.notSet")}</p></div>
                <RoleBadge role={m.role} showMusician />
              </li>
            ))}
            {o.permissions.manageMembers && (
              <li className="px-4 py-3 text-sm"><button onClick={() => setTab("settings")} className="text-indigo-600 hover:underline">{t("orchestra.manageMembersLink")}</button></li>
            )}
          </ul>
        )}

        {tab === "collections" && (
          <CollectionsManager orchestraId={id} canShare={!!o?.permissions.manageScores} onPick={(c) => { setCollection(c); setTab("scores"); }} />
        )}

        {tab === "scores" && (
          <>
            <div className="flex gap-2">
              <input type="search" className="input min-w-0 flex-1" placeholder={t("orchestra.searchPlaceholder")} value={q} onChange={(e) => setQ(e.target.value)} />
              <button type="button" className="btn-ghost shrink-0 sm:hidden" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
                {t("common.filters")}{activeFilters ? ` (${activeFilters})` : ""}
              </button>
              {o?.permissions.manageScores && <button className="btn-primary shrink-0" onClick={() => setAdding(true)}>{t("orchestra.addScore")}</button>}
            </div>
            <div className={`${showFilters ? "grid" : "hidden"} grid-cols-2 gap-2 sm:flex sm:flex-wrap`}>
              <select className="input sm:w-36" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">{t("category.all")}</option><option value="worship">{t("category.worship")}</option><option value="orchestra">{t("category.orchestra")}</option>
              </select>
              <select className="input sm:w-40" value={instrument} onChange={(e) => setInstrument(e.target.value)} aria-label={t("instrument.label")}>
                <option value="">{t("instrument.all")}</option>
                {INSTRUMENTS.map((i) => <option key={i.key} value={i.key}>{instrumentLabel(t, i.key)}</option>)}
              </select>
              <select className="input sm:w-32" value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="">{t("source.all")}</option><option value="pdf">{t("source.pdf")}</option><option value="image">{t("source.image")}</option><option value="text">{t("source.text")}</option><option value="drive">{t("source.drive")}</option><option value="site">{t("source.site")}</option>
              </select>
              <select className="input sm:w-44" value={collection} onChange={(e) => setCollection(e.target.value)} aria-label={t("collections.title")}>
                <option value="">{t("collections.all")}</option>
                {collectionList?.some((c) => c.shared) && (
                  <optgroup label={t("collections.shared")}>
                    {collectionList.filter((c) => c.shared).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                )}
                {collectionList?.some((c) => !c.shared) && (
                  <optgroup label={t("collections.personal")}>
                    {collectionList.filter((c) => !c.shared).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </optgroup>
                )}
              </select>
              <button type="button" aria-pressed={favorites} onClick={() => setFavorites((v) => !v)}
                className={`input col-span-2 flex items-center justify-center gap-1 sm:col-span-1 sm:w-auto ${favorites ? "border-amber-400 bg-amber-50 text-amber-700" : ""}`}>
                {favorites ? "★" : "☆"} {t("favorites.filter")}
              </button>
            </div>
            {adding && (
              <Modal onClose={() => setAdding(false)} label={t("orchestra.addScore")}>
                <AddScore orchestraId={id} onDone={() => setAdding(false)} />
              </Modal>
            )}
            <WorkList orchestraId={id} pages={scores?.pages} hasNextPage={!!hasNextPage}
              isFetchingNextPage={isFetchingNextPage} isFetching={isFetching} fetchNextPage={() => fetchNextPage()} />
          </>
        )}
      </main>
    </>
  );
}
