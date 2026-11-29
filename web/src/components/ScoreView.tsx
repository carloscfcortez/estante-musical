"use client";
import { useRouter } from "next/navigation";
import PdfViewer from "./PdfViewer";
import { useDeleteScore, useScore } from "@/lib/queries";
import { INSTRUMENTS } from "@/lib/search/instruments";

export default function ScoreView({ scoreId, embedded = false }: { scoreId: string; embedded?: boolean }) {
  const { data: s, error } = useScore(scoreId);
  const del = useDeleteScore(s?.orchestra_id ?? "");
  const router = useRouter();
  if (error) return <p className="p-8 text-center text-slate-500">Partitura não encontrada.</p>;
  if (!s) return <p className="p-8 text-center text-slate-500">Carregando…</p>;
  const inst = s.instrument ? INSTRUMENTS.find((i) => i.key === s.instrument!.split(":")[0])?.label ?? s.instrument : null;

  return (
    <div className="space-y-3">
      {!embedded && (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold">{s.title}</h1>
            <p className="text-sm text-slate-500">{[s.composer, inst, s.category === "louvor" ? "Louvor" : "Orquestra", s.tags].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="flex gap-2">
            {s.source_type === "pdf" && <a className="btn-ghost" href={`/api/partituras/${s.id}/arquivo`} download={s.file_name ?? undefined}>Baixar</a>}
            {s.source_url && <a className="btn-ghost" href={s.source_url} target="_blank" rel="noreferrer">Abrir fonte</a>}
            {s.can_delete && (
              <button className="btn-ghost text-red-600" onClick={async () => {
                if (!confirm("Excluir esta partitura?")) return;
                await del.mutateAsync(s.id); router.replace(`/o/${s.orchestra_id}`);
              }}>Excluir</button>
            )}
          </div>
        </div>
      )}
      {s.source_type === "pdf" ? (
        <PdfViewer scoreId={s.id} />
      ) : s.embed_url ? (
        <iframe src={s.embed_url} className="h-[calc(100vh-10rem)] w-full rounded-xl border bg-white" allow="fullscreen" />
      ) : (
        <div className="card text-center text-sm text-slate-600">
          Esta partitura está em um site externo.{" "}
          <a className="text-indigo-600 underline" href={s.source_url ?? "#"} target="_blank" rel="noreferrer">Abrir {s.source_url}</a>
        </div>
      )}
    </div>
  );
}
