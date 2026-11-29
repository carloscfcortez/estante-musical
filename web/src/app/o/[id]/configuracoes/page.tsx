"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/Header";
import { errorMessage, http } from "@/lib/http";
import { useAddMember, useCancelInvite, useMe, useOrchestra, useRemoveMember, useUpdateOrchestra } from "@/lib/queries";
import { INSTRUMENTS } from "@/lib/search/instruments";

const instLabel = (k: string | null) => (k ? INSTRUMENTS.find((i) => i.key === k.split(":")[0])?.label ?? k : null);

export default function OrchestraSettings({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const qc = useQueryClient();
  const { data: o, error } = useOrchestra(id);
  const { data: me } = useMe();
  const update = useUpdateOrchestra(id);
  const add = useAddMember(id);
  const remove = useRemoveMember(id);
  const cancel = useCancelInvite(id);
  const leave = useMutation({
    mutationFn: () => http.delete(`orquestras/${id}`).json(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orchestras"] }); router.push("/"); },
  });

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saved, setSaved] = useState(false);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { if (o) { setName(o.name); setDescription(o.description ?? ""); } }, [o]);

  if (error) return (<><Header /><p className="p-8 text-center text-slate-500">Orquestra não encontrada.</p></>);
  if (!o) return (<><Header /><p className="p-8 text-center text-slate-500">Carregando…</p></>);
  const isAdmin = o.role === "admin";

  return (
    <>
      <Header />
      <main className="mx-auto max-w-2xl space-y-4 p-4">
        <div>
          <Link href={`/o/${id}`} className="text-xs text-slate-500 hover:underline">← {o.name}</Link>
          <h1 className="text-2xl font-semibold">Configurações</h1>
        </div>

        {!isAdmin && <p className="card text-sm text-slate-600">Só administradores podem alterar a orquestra.</p>}

        {isAdmin && (
          <form className="card space-y-3" onSubmit={async (e) => {
            e.preventDefault();
            setMsg(null);
            try {
              await update.mutateAsync({ name, description });
              setSaved(true); setTimeout(() => setSaved(false), 2000);
            } catch (err) { setMsg({ ok: false, text: await errorMessage(err) }); }
          }}>
            <h2 className="font-semibold">Dados da orquestra</h2>
            <div><label className="label">Nome</label><input className="input" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} required /></div>
            <div><label className="label">Descrição (opcional)</label><input className="input" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            <button className="btn-primary" disabled={update.isPending || !name.trim()}>{saved ? "Salvo ✓" : "Salvar"}</button>
          </form>
        )}

        <section className="card space-y-3">
          <h2 className="font-semibold">Membros ({o.members.length})</h2>
          {isAdmin && (
            <form className="flex flex-col gap-2 sm:flex-row" onSubmit={async (e) => {
              e.preventDefault();
              setMsg(null);
              try {
                const r = await add.mutateAsync(email);
                setMsg({ ok: true, text: r.status === "adicionado"
                  ? `${email} foi adicionado.`
                  : `${email} ainda não tem conta. O convite fica pendente e vale quando a pessoa entrar no app com esse e-mail.` });
                setEmail("");
              } catch (err) { setMsg({ ok: false, text: await errorMessage(err) }); }
            }}>
              <input className="input flex-1" type="email" placeholder="E-mail do músico" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <button className="btn-primary" disabled={add.isPending}>Adicionar</button>
            </form>
          )}
          {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
          {isAdmin && <p className="text-xs text-slate-500">Também dá para entrar com o código de convite <b className="font-mono tracking-widest">{o.invite_code}</b>.</p>}

          <ul className="divide-y divide-slate-100">
            {o.members.map((m) => {
              const canRemove = isAdmin && m.id !== me?.id && m.id !== o.created_by;
              return (
                <li key={m.id} className="flex items-center gap-3 py-2">
                  {m.image ? <img src={m.image} alt="" className="h-8 w-8 rounded-full" /> : <div className="h-8 w-8 rounded-full bg-slate-200" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{m.name ?? m.email}{m.id === me?.id ? " (você)" : ""}</p>
                    <p className="truncate text-xs text-slate-500">{m.email} · {instLabel(m.instrument) ?? "Instrumento não informado"}</p>
                  </div>
                  {m.role === "admin" && <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">admin</span>}
                  {canRemove && (
                    <button className="text-xs text-red-600 hover:underline disabled:opacity-50" disabled={remove.isPending}
                      onClick={async () => {
                        if (!confirm(`Remover ${m.name ?? m.email} da orquestra?`)) return;
                        setMsg(null);
                        try { await remove.mutateAsync(m.id); } catch (err) { setMsg({ ok: false, text: await errorMessage(err) }); }
                      }}>Remover</button>
                  )}
                </li>
              );
            })}
          </ul>

          {isAdmin && o.invites.length > 0 && (
            <>
              <h3 className="pt-2 text-sm font-medium text-slate-600">Convites pendentes</h3>
              <ul className="divide-y divide-slate-100">
                {o.invites.map((i) => (
                  <li key={i.email} className="flex items-center gap-3 py-2 text-sm">
                    <span className="flex-1 truncate text-slate-600">{i.email}</span>
                    <button className="text-xs text-slate-500 hover:underline" onClick={() => cancel.mutate(i.email)}>Cancelar</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card space-y-2">
          <h2 className="font-semibold">Sair da orquestra</h2>
          <p className="text-sm text-slate-500">Você deixa de ver as partituras desta orquestra.</p>
          <button className="btn-ghost text-red-600" disabled={leave.isPending} onClick={async () => {
            if (!confirm("Sair desta orquestra?")) return;
            setMsg(null);
            try { await leave.mutateAsync(); } catch (err) { setMsg({ ok: false, text: await errorMessage(err) }); window.scrollTo(0, 0); }
          }}>Sair</button>
        </section>
      </main>
    </>
  );
}
