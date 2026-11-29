"use client";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { useMe, useUpdateMe } from "@/lib/queries";
import { INSTRUMENTS } from "@/lib/search/instruments";

export default function Perfil() {
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [name, setName] = useState("");
  const [inst, setInst] = useState("");
  const [part, setPart] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!me) return;
    setName(me.name ?? "");
    const [k, p] = (me.instrument ?? "").split(":");
    setInst(k ?? ""); setPart(p ?? "");
  }, [me]);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-lg p-4">
        <form className="card space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          await update.mutateAsync({ name, instrument: inst ? (part ? `${inst}:${part}` : inst) : null });
          setSaved(true); setTimeout(() => setSaved(false), 2000);
        }}>
          <h1 className="text-lg font-semibold">Meu perfil</h1>
          <div><label className="label">E-mail</label><p className="text-sm">{me?.email}</p></div>
          <div><label className="label">Nome</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="label">Instrumento que eu toco</label>
              <select className="input" value={inst} onChange={(e) => setInst(e.target.value)}>
                <option value="">Nenhum</option>
                {INSTRUMENTS.map((i) => <option key={i.key} value={i.key}>{i.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Parte (opcional)</label>
              <select className="input" value={part} onChange={(e) => setPart(e.target.value)} disabled={!inst}>
                <option value="">—</option><option value="1">1ª</option><option value="2">2ª</option><option value="3">3ª</option>
              </select>
            </div>
          </div>
          <p className="text-xs text-slate-500">Na busca, as partituras do seu instrumento aparecem primeiro, marcadas como recomendadas.</p>
          <button className="btn-primary" disabled={update.isPending}>{saved ? "Salvo ✓" : "Salvar"}</button>
        </form>
      </main>
    </>
  );
}
