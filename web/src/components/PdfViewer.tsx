"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslate } from "@tolgee/react";
import { http } from "@/lib/http";

type PDFDoc = { numPages: number; getPage: (n: number) => Promise<any>; destroy: () => Promise<void> };

// Visualizador de PDF (pdf.js): rolagem contínua, zoom e tela cheia. Funciona no celular.
export default function PdfViewer({ scoreId }: { scoreId: string }) {
  const { t } = useTranslate();
  const wrap = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDoc | null>(null);
  const [zoom, setZoom] = useState(1);
  const [err, setErr] = useState(false);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let loaded: PDFDoc | null = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const data = await http.get(`scores/${scoreId}/file`).arrayBuffer();
        loaded = (await pdfjs.getDocument({ data }).promise) as unknown as PDFDoc;
        if (!cancelled) setDoc(loaded);
      } catch (e) {
        console.error(e);
        if (!cancelled) setErr(true);
      }
    })();
    return () => { cancelled = true; loaded?.destroy(); };
  }, [scoreId]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!doc || !width || !pagesRef.current) return;
    const container = pagesRef.current;
    let cancelled = false;
    container.innerHTML = "";
    (async () => {
      const dpr = window.devicePixelRatio || 1;
      for (let n = 1; n <= doc.numPages && !cancelled; n++) {
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const scale = ((width - 16) / base.width) * zoom;
        const vp = page.getViewport({ scale: scale * dpr });
        const canvas = document.createElement("canvas");
        canvas.width = vp.width; canvas.height = vp.height;
        canvas.style.width = `${vp.width / dpr}px`;
        canvas.style.height = `${vp.height / dpr}px`;
        canvas.className = "mx-auto mb-3 bg-white shadow";
        container.appendChild(canvas);
        await page.render({ canvasContext: canvas.getContext("2d")!, viewport: vp }).promise;
      }
    })();
    return () => { cancelled = true; };
  }, [doc, width, zoom]);

  return (
    <div ref={wrap} className="relative overflow-hidden rounded-xl bg-slate-200">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-slate-800/90 px-3 py-2 text-sm text-white">
        <span>{doc ? t("score.pages", { count: doc.numPages }) : err ? t("score.pdfError") : t("common.loading")}</span>
        <div className="flex items-center gap-1">
          <button className="rounded px-2 py-1 hover:bg-white/10" aria-label={t("score.zoomOut")} onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>−</button>
          <span className="w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button className="rounded px-2 py-1 hover:bg-white/10" aria-label={t("score.zoomIn")} onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>+</button>
          <button className="ml-2 rounded px-2 py-1 hover:bg-white/10" aria-label={t("score.fullscreen")} onClick={() => wrap.current?.requestFullscreen?.()}>⛶</button>
        </div>
      </div>
      <div className="max-h-[calc(100vh-10rem)] overflow-auto p-2 [:fullscreen_&]:max-h-screen">
        <div ref={pagesRef} />
      </div>
    </div>
  );
}
