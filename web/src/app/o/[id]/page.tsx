"use client";
import Link from "next/link";
import { use, useDeferredValue, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import AddScore from "@/components/AddScore";
import SourcesPanel from "@/components/SourcesPanel";
import WorkList from "@/components/WorkList";
import { useNewInviteCode, useOrchestra, useScores } from "@/lib/queries";
import { INSTRUMENTS } from "@/lib/search/instruments";

const SOURCE_LABEL = { pdf: "PDF", site: "Site", drive: "Drive" } as const;
const instLabel = (k: string | null) => (k ? INSTRUMENTS.find((i) => i.key === k.split(":")[0])?.label ?? k : null);

export default function OrchestraPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: o, error } = useOrchestra(id);
  // Busca e filtros ficam na URL (?q=&categoria=&fonte=): ao voltar da partitura, a lista volta igual.
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [categoria, setCategoria] = useState(sp.get("categoria") ?? "");
  const [fonte, setFonte] = useState(sp.get("fonte") ?? "");
  const dq = useDeferredValue(q);
  useEffect(() => {
    const t = setTimeout(() => {
      const next = new URLSearchParams();
      if (q.trim()) next.set("q", q.trim());
      if (categoria) next.set("categoria", categoria);
      if (fonte) next.set("fonte", fonte);
      const qs = next.toString();
      if (qs !== sp.toString()) router.replace(`/o/${id}${qs ? `?${qs}` : ""}`, { scroll: false });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, categoria, fonte]);
  const { data: scores, isFetching, hasNextPage, isFetchingNextPage, fetchNextPage } = useScores(id, { q: dq, categoria, fonte });
  const newCode = useNewInviteCode(id);
  const [tab, setTab] = useState<"partituras" | "fontes" | "membros">("partituras");
  const [adding, setAdding] = useState(false);

  if (error) return (<><Header /><p className="p-8 text-center text-slate-500">Orquestra não encontrada.</p></>);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link href="/" className="text-xs text-slate-500 hover:underline">← Orquestras</Link>
            <h1 className="flex items-center gap-2 text-2xl font-semibold">
              {o?.name ?? "…"}
              {o && <Link href={`/o/${id}/configuracoes`} title="Configurações" className="text-base font-normal text-slate-400 hover:text-slate-700">⚙︎</Link>}
            </h1>
            {o?.description && <p className="text-sm text-slate-500">{o.description}</p>}
          </div>
          {o && (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-sm">
              Código de convite: <b className="font-mono tracking-widest">{o.invite_code}</b>
              <button className="ml-2 text-xs text-indigo-600" onClick={() => navigator.clipboard?.writeText(o.invite_code)}>copiar</button>
              {o.role === "admin" && <button className="ml-2 text-xs text-slate-500" onClick={() => newCode.mutate()}>novo</button>}
            </div>
          )}
        </div>

        <div className="flex gap-4 border-b border-slate-200 text-sm">
          {(["partituras", "fontes", "membros"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-1 pb-2 capitalize ${tab === t ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500"}`}>
              {t}{t === "membros" && o ? ` (${o.members.length})` : ""}
            </button>
          ))}
        </div>

        {tab === "fontes" && o && <SourcesPanel orchestraId={id} isAdmin={o.role === "admin"} />}

        {tab === "membros" && o && (
          <ul className="card divide-y divide-slate-100 p-0">
            {o.members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                {m.image ? <img src={m.image} alt="" className="h-8 w-8 rounded-full" /> : <div className="h-8 w-8 rounded-full bg-slate-200" />}
                <div className="flex-1"><p className="text-sm font-medium">{m.name ?? m.email}</p><p className="text-xs text-slate-500">{instLabel(m.instrument) ?? "Instrumento não informado"}</p></div>
                {m.role === "admin" && <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">admin</span>}
              </li>
            ))}
            {o.role === "admin" && (
              <li className="px-4 py-3 text-sm"><Link href={`/o/${id}/configuracoes`} className="text-indigo-600 hover:underline">Adicionar ou remover membros →</Link></li>
            )}
          </ul>
        )}

        {tab === "partituras" && (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input className="input flex-1" placeholder="Buscar por título, compositor, instrumento, hino…" value={q} onChange={(e) => setQ(e.target.value)} />
              <select className="input sm:w-36" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="">Todas</option><option value="louvor">Louvor</option><option value="orquestra">Orquestra</option>
              </select>
              <select className="input sm:w-32" value={fonte} onChange={(e) => setFonte(e.target.value)}>
                <option value="">Toda fonte</option><option value="pdf">PDF</option><option value="drive">Drive</option><option value="site">Site</option>
              </select>
              <button className="btn-primary" onClick={() => setAdding((v) => !v)}>{adding ? "Fechar" : "+ Partitura"}</button>
            </div>
            {adding && <AddScore orchestraId={id} onDone={() => setAdding(false)} />}
            <WorkList orchestraId={id} pages={scores?.pages} hasNextPage={!!hasNextPage}
              isFetchingNextPage={isFetchingNextPage} isFetching={isFetching} fetchNextPage={() => fetchNextPage()} />
          </>
        )}
      </main>
    </>
  );
}
