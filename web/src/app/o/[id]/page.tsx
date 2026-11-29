"use client";
import Link from "next/link";
import { use, useDeferredValue, useState } from "react";
import Header from "@/components/Header";
import AddScore from "@/components/AddScore";
import { useNewInviteCode, useOrchestra, useScores } from "@/lib/queries";
import { INSTRUMENTS } from "@/lib/search/instruments";

const SOURCE_LABEL = { pdf: "PDF", site: "Site", drive: "Drive" } as const;
const instLabel = (k: string | null) => (k ? INSTRUMENTS.find((i) => i.key === k.split(":")[0])?.label ?? k : null);

export default function OrchestraPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: o, error } = useOrchestra(id);
  const [q, setQ] = useState("");
  const [categoria, setCategoria] = useState("");
  const [fonte, setFonte] = useState("");
  const dq = useDeferredValue(q);
  const { data: scores, isFetching } = useScores(id, { q: dq, categoria, fonte });
  const newCode = useNewInviteCode(id);
  const [tab, setTab] = useState<"partituras" | "membros">("partituras");
  const [adding, setAdding] = useState(false);

  if (error) return (<><Header /><p className="p-8 text-center text-slate-500">Orquestra não encontrada.</p></>);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link href="/" className="text-xs text-slate-500 hover:underline">← Orquestras</Link>
            <h1 className="text-2xl font-semibold">{o?.name ?? "…"}</h1>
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
          {(["partituras", "membros"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-1 pb-2 capitalize ${tab === t ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500"}`}>
              {t}{t === "membros" && o ? ` (${o.members.length})` : ""}
            </button>
          ))}
        </div>

        {tab === "membros" && o && (
          <ul className="card divide-y divide-slate-100 p-0">
            {o.members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                {m.image ? <img src={m.image} alt="" className="h-8 w-8 rounded-full" /> : <div className="h-8 w-8 rounded-full bg-slate-200" />}
                <div className="flex-1"><p className="text-sm font-medium">{m.name ?? m.email}</p><p className="text-xs text-slate-500">{instLabel(m.instrument) ?? "Instrumento não informado"}</p></div>
                {m.role === "admin" && <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">admin</span>}
              </li>
            ))}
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
            <ul className={`card divide-y divide-slate-100 p-0 ${isFetching ? "opacity-70" : ""}`}>
              {scores?.length ? scores.map((s) => (
                <li key={s.id}>
                  <Link href={`/o/${id}/p/${s.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                    <span className="text-xl">{s.source_type === "pdf" ? "📄" : s.source_type === "drive" ? "🗂️" : "🔗"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.title}</p>
                      <p className="truncate text-xs text-slate-500">{[s.composer, instLabel(s.instrument), s.category === "louvor" ? "Louvor" : "Orquestra"].filter(Boolean).join(" · ")}</p>
                    </div>
                    {s.recommended ? <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">Seu instrumento</span> : null}
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{SOURCE_LABEL[s.source_type]}</span>
                  </Link>
                </li>
              )) : <li className="p-6 text-center text-sm text-slate-500">{scores ? "Nenhuma partitura encontrada." : "Carregando…"}</li>}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
