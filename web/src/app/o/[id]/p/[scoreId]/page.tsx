"use client";
import Link from "next/link";
import { use } from "react";
import Header from "@/components/Header";
import ScoreView from "@/components/ScoreView";

export default function ScorePage({ params }: { params: Promise<{ id: string; scoreId: string }> }) {
  const { id, scoreId } = use(params);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl space-y-2 p-4">
        <Link href={`/o/${id}`} className="text-xs text-slate-500 hover:underline">← Voltar</Link>
        <ScoreView scoreId={scoreId} />
      </main>
    </>
  );
}
