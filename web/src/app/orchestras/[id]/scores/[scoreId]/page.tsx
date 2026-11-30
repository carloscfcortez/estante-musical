"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useState } from "react";
import { consumeOpenedFromList } from "@/lib/nav";
import Header from "@/components/Header";
import ScoreView from "@/components/ScoreView";
import { useTranslate } from "@tolgee/react";

export default function ScorePage({ params }: { params: Promise<{ id: string; scoreId: string }> }) {
  const { id, scoreId } = use(params);
  const { t } = useTranslate();
  const router = useRouter();
  // "list" = busca/filtros da list de onde a partitura foi aberta
  const list = useSearchParams().get("list");
  const [fromList] = useState(consumeOpenedFromList);
  const backHref = `/orchestras/${id}${list ? `?${list}` : ""}`;
  return (
    <div className="flex h-[100dvh] flex-col">
      <Header />
      <main className="flex min-h-0 flex-1 flex-col">
        <ScoreView scoreId={scoreId} back={
        <Link
          href={backHref}
          onClick={(e) => {
            // veio da list: volta no histórico (mantém filtros e posição da rolagem)
            if (fromList) { e.preventDefault(); router.back(); }
          }}
          className="shrink-0 rounded-full px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          aria-label={t("common.back")} title={t("common.back")}
        >
          ←
        </Link>
        } />
      </main>
    </div>
  );
}
