"use client";
import { useState } from "react";
import { useAddScore } from "@/lib/queries";
import { errorMessage } from "@/lib/http";
import { INSTRUMENTS } from "@/lib/search/instruments";

export default function AddScore({ orchestraId, onDone }: { orchestraId: string; onDone: () => void }) {
  const add = useAddScore(orchestraId);
  const [mode, setMode] = useState<"arquivo" | "url">("arquivo");
  const [err, setErr] = useState<string | null>(null);

  return (
    <form className="card grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault(); setErr(null);
      const fd = new FormData(e.currentTarget);
      if (mode === "arquivo") fd.delete("url"); else fd.delete("arquivo");
      try { await add.mutateAsync(fd); onDone(); } catch (x) { setErr(await errorMessage(x)); }
    }}>
      <div className="flex gap-2 sm:col-span-2">
        <button type="button" className={mode === "arquivo" ? "btn-primary" : "btn-ghost"} onClick={() => setMode("arquivo")}>Enviar PDF</button>
        <button type="button" className={mode === "url" ? "btn-primary" : "btn-ghost"} onClick={() => setMode("url")}>Link (site / Google Drive)</button>
      </div>
      {mode === "arquivo"
        ? <div className="sm:col-span-2"><label className="label">Arquivo PDF</label><input name="arquivo" type="file" accept="application/pdf,.pdf" required className="input" /></div>
        : <div className="sm:col-span-2"><label className="label">Link</label><input name="url" type="url" required placeholder="https://drive.google.com/file/d/…" className="input" /></div>}
      <div><label className="label">Título</label><input name="titulo" required className="input" placeholder="Ex.: Hino 50 – Grandioso és Tu" /></div>
      <div><label className="label">Compositor / autor</label><input name="compositor" className="input" /></div>
      <div><label className="label">Categoria</label>
        <select name="categoria" className="input"><option value="louvor">Louvor</option><option value="orquestra">Orquestra</option></select>
      </div>
      <div><label className="label">Instrumento da partitura</label>
        <select name="instrumento" className="input"><option value="">Grade / todos</option>{INSTRUMENTS.map((i) => <option key={i.key} value={i.key}>{i.label}</option>)}</select>
      </div>
      <div className="sm:col-span-2"><label className="label">Tags (opcional)</label><input name="tags" className="input" placeholder="natal, santa ceia, tom de Sol…" /></div>
      {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      <div className="sm:col-span-2"><button className="btn-primary" disabled={add.isPending}>{add.isPending ? "Enviando…" : "Salvar partitura"}</button></div>
    </form>
  );
}
