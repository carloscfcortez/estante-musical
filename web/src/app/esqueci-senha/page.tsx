"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import AuthCard from "@/components/AuthCard";
import { errorMessage, http } from "@/lib/http";

function Form() {
  const [email, setEmail] = useState(useSearchParams().get("email") ?? "");
  const [sent, setSent] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (sent) return (
    <>
      <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{sent}</p>
      <p className="text-center text-sm text-slate-500">Confira também a caixa de spam. O link vale por 1 hora.</p>
      <Link href="/login" className="btn-ghost w-full">Voltar para entrar</Link>
    </>
  );

  return (
    <>
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null); setBusy(true);
        try { const r = await http.post("auth/senha/esqueci", { json: { email } }).json<{ message: string }>(); setSent(r.message); }
        catch (x) { setErr(await errorMessage(x)); }
        setBusy(false);
      }}>
        <div><label className="label">E-mail da sua conta</label><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? "Enviando…" : "Enviar link"}</button>
      </form>
      <p className="text-center text-sm"><Link href="/login" className="text-indigo-600 hover:underline">Voltar para entrar</Link></p>
    </>
  );
}

export default function EsqueciSenha() {
  return (
    <AuthCard title="Esqueci minha senha" subtitle="Enviamos um link para você criar uma nova senha">
      <Suspense><Form /></Suspense>
    </AuthCard>
  );
}
