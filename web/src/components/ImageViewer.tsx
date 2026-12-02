"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslate } from "@tolgee/react";
import { http } from "@/lib/http";

// Visualizador de partitura em imagens (uma por página): largura da tela, zoom e tela cheia.
// As imagens vêm da API com o login (cookie no web, token na WebView do app), por isso viram blob: URLs.
export default function ImageViewer({ scoreId, pages }: { scoreId: string; pages: number }) {
  const { t } = useTranslate();
  const wrap = useRef<HTMLDivElement>(null);
  const [urls, setUrls] = useState<(string | null)[]>([]);
  const [err, setErr] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let cancelled = false;
    const made: string[] = [];
    setUrls([]); setErr(false);
    (async () => {
      const out = await Promise.all(Array.from({ length: Math.max(pages, 1) }, async (_, i) => {
        try {
          const blob = await http.get(`scores/${scoreId}/file`, { searchParams: { page: i + 1 } }).blob();
          const u = URL.createObjectURL(blob);
          made.push(u);
          return u;
        } catch (e) {
          console.error(e);
          return null;
        }
      }));
      if (cancelled) return;
      setUrls(out);
      if (out.every((u) => !u)) setErr(true);
    })();
    return () => { cancelled = true; made.forEach((u) => URL.revokeObjectURL(u)); };
  }, [scoreId, pages]);

  const loaded = urls.length > 0;
  return (
    <div ref={wrap} className="relative flex min-h-0 flex-1 flex-col bg-slate-200">
      <div className="z-10 flex shrink-0 items-center justify-between gap-2 bg-slate-800/90 px-3 py-2 text-sm text-white">
        <span>{err ? t("score.imageError") : loaded ? t("score.pages", { count: pages }) : t("common.loading")}</span>
        <div className="flex items-center gap-1">
          <button className="rounded px-2 py-1 hover:bg-white/10" aria-label={t("score.zoomOut")} onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>−</button>
          <span className="w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button className="rounded px-2 py-1 hover:bg-white/10" aria-label={t("score.zoomIn")} onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>+</button>
          <button className="ml-2 rounded px-2 py-1 hover:bg-white/10" aria-label={t("score.fullscreen")} onClick={() => wrap.current?.requestFullscreen?.()}>⛶</button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {urls.map((u, i) => u ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={u} alt={t("score.pages", { count: i + 1 })} className="mx-auto mb-1 block max-w-none bg-white"
            style={{ width: `calc(min(100%, 60rem) * ${zoom})` }} />
        ) : (
          <p key={i} className="mx-auto mb-1 bg-white p-6 text-center text-sm text-slate-500">{t("score.imageError")}</p>
        ))}
      </div>
    </div>
  );
}
