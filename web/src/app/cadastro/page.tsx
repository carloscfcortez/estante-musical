"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuthCard from "@/components/AuthCard";
import { errorMessage, http } from "@/lib/http";

export default function Cadastro() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <AuthCard title="Criar conta" subtitle="Cadastre-se com e-mail e senha">
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null);
        if (password !== confirm) return setErr("As senhas não conferem.");
        setBusy(true);
        try {
          await http.post("auth/cadastro", { json: { name, email, password } });
          router.push(`/login?ok=cadastro&email=${encodeURIComponent(email)}`);
        } catch (x) { setErr(await errorMessage(x)); setBusy(false); }
      }}>
        <div><label className="label">Nome</label><input className="input" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label">E-mail</label><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label">Senha (mínimo 8 caracteres)</label><input className="input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <div><label className="label">Confirmar senha</label><input className="input" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? "Criando…" : "Criar conta"}</button>
      </form>
      <p className="text-center text-sm text-slate-600">Já tem conta? <Link href="/login" className="font-medium text-indigo-600 hover:underline">Entrar</Link></p>
    </AuthCard>
  );
}
