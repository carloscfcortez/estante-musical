"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Header from "./Header";
import { useCreateOrchestra, useJoinOrchestra, useMe, useOrchestras } from "@/lib/queries";
import { errorMessage } from "@/lib/http";

export default function Dashboard() {
  const router = useRouter();
  const { data: me } = useMe();
  const { data: list, isLoading } = useOrchestras();
  const create = useCreateOrchestra();
  const join = useJoinOrchestra();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-6 p-4">
        {me && !me.instrument && (
          <Link href="/perfil" className="block rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800 hover:bg-indigo-100">
            🎻 Informe o instrumento que você toca para ver primeiro as partituras do seu instrumento. <b>Configurar perfil →</b>
          </Link>
        )}
        <section>
          <h2 className="mb-3 text-lg font-semibold">Minhas orquestras</h2>
          {isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : list?.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map((o) => (
                <Link key={o.id} href={`/o/${o.id}`} className="card hover:border-indigo-300">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold">{o.name}</h3>
                    {o.role === "admin" && <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">admin</span>}
                  </div>
                  {o.description && <p className="mt-1 text-sm text-slate-500">{o.description}</p>}
                  <p className="mt-2 text-xs text-slate-400">{o.members} membros · {o.scores} partituras</p>
                </Link>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">Você ainda não participa de nenhuma orquestra.</p>}
        </section>

        {err && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <form className="card space-y-3" onSubmit={async (e) => {
            e.preventDefault(); setErr(null);
            try { const r = await create.mutateAsync({ name, description: desc }); router.push(`/o/${r.id}`); }
            catch (x) { setErr(await errorMessage(x)); }
          }}>
            <h3 className="font-semibold">Cadastrar orquestra</h3>
            <input className="input" required placeholder="Nome (ex.: Orquestra Central)" value={name} onChange={(e) => setName(e.target.value)} />
            <input className="input" placeholder="Descrição (opcional)" value={desc} onChange={(e) => setDesc(e.target.value)} />
            <button className="btn-primary" disabled={create.isPending}>Criar</button>
          </form>
          <form className="card space-y-3" onSubmit={async (e) => {
            e.preventDefault(); setErr(null);
            try { const r = await join.mutateAsync(code); router.push(`/o/${r.id}`); }
            catch (x) { setErr(await errorMessage(x)); }
          }}>
            <h3 className="font-semibold">Entrar em uma orquestra</h3>
            <input className="input uppercase tracking-widest" required maxLength={6} placeholder="Código de convite" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn-primary" disabled={join.isPending}>Entrar</button>
          </form>
        </div>
      </main>
    </>
  );
}
