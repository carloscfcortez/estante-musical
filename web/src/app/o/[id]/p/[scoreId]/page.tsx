"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useState } from "react";
import { consumeOpenedFromList } from "@/lib/nav";
import Header from "@/components/Header";
import ScoreView from "@/components/ScoreView";

export default function ScorePage({ params }: { params: Promise<{ id: string; scoreId: string }> }) {
  const { id, scoreId } = use(params);
  const router = useRouter();
  // "lista" = busca/filtros da lista de onde a partitura foi aberta
  const lista = useSearchParams().get("lista");
  const [fromList] = useState(consumeOpenedFromList);
  const backHref = `/o/${id}${lista ? `?${lista}` : ""}`;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-2 p-4">
        <Link
          href={backHref}
          onClick={(e) => {
            // veio da lista: volta no histórico (mantém filtros e posição da rolagem)
            if (fromList) { e.preventDefault(); router.back(); }
          }}
          className="text-xs text-slate-500 hover:underline"
        >
          ← Voltar
        </Link>
        <ScoreView scoreId={scoreId} />
      </main>
    </>
  );
}
