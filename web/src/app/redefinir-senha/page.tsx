"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import AuthCard from "@/components/AuthCard";
import { errorMessage, http } from "@/lib/http";

function Form() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!token) return (
    <>
      <p className="text-sm text-slate-600">Link incompleto. Peça um novo link de redefinição.</p>
      <Link href="/esqueci-senha" className="btn-primary w-full">Pedir novo link</Link>
    </>
  );

  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setErr(null);
      if (password !== confirm) return setErr("As senhas não conferem.");
      setBusy(true);
      try { await http.post("auth/senha/redefinir", { json: { token, password } }); router.push("/login?ok=senha"); }
      catch (x) { setErr(await errorMessage(x)); setBusy(false); }
    }}>
      <div><label className="label">Nova senha (mínimo 8 caracteres)</label><input className="input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      <div><label className="label">Confirmar nova senha</label><input className="input" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
      {err && <p className="text-sm text-red-600">{err} {err.includes("expirou") && <Link href="/esqueci-senha" className="underline">Pedir novo link</Link>}</p>}
      <button className="btn-primary w-full py-3" disabled={busy}>{busy ? "Salvando…" : "Salvar nova senha"}</button>
    </form>
  );
}

export default function RedefinirSenha() {
  return (
    <AuthCard title="Criar nova senha">
      <Suspense><Form /></Suspense>
    </AuthCard>
  );
}
