"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useMe } from "@/lib/queries";

export default function Header() {
  const { data: me } = useMe();
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <span className="text-xl">🎼</span> Estante Musical
        </Link>
        {me && (
          <div className="flex items-center gap-3 text-sm">
            <Link href="/perfil" className="flex items-center gap-2 text-slate-600 hover:text-slate-900">
              {me.image ? <img src={me.image} alt="" className="h-7 w-7 rounded-full" /> : null}
              <span className="hidden sm:inline">{me.name ?? me.email}</span>
            </Link>
            <button onClick={() => signOut({ callbackUrl: "/" })} className="text-slate-500 hover:text-slate-900">Sair</button>
          </div>
        )}
      </div>
    </header>
  );
}
