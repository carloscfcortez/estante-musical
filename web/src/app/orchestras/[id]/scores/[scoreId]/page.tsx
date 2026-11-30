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
        <div className="mx-auto w-full max-w-5xl px-4 pt-3 pb-1">
        <Link
          href={backHref}
          onClick={(e) => {
            // veio da list: volta no histórico (mantém filtros e posição da rolagem)
            if (fromList) { e.preventDefault(); router.back(); }
          }}
          className="text-xs text-slate-500 hover:underline"
        >
          ← {t("common.back")}
        </Link>
        </div>
        <ScoreView scoreId={scoreId} />
      </main>
    </div>
  );
}
