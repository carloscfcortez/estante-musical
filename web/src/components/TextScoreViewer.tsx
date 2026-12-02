"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslate } from "@tolgee/react";

const SIZES = [14, 16, 18, 20, 24, 28, 32, 40];
const KEY = "text-score-size";

// Visualizador de partitura de texto (letra/cifra). O HTML já vem sanitizado pela API (lib/richText.ts).
// Tamanho da letra ajustável (lembrado neste aparelho) e tela cheia.
export default function TextScoreViewer({ html }: { html: string }) {
  const { t } = useTranslate();
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(2);
  useEffect(() => {
    try { const v = Number(localStorage.getItem(KEY)); if (v >= 0 && v < SIZES.length) setSize(v); } catch { /* sem storage */ }
  }, []);
  const change = (d: number) => setSize((v) => {
    const n = Math.min(SIZES.length - 1, Math.max(0, v + d));
    try { localStorage.setItem(KEY, String(n)); } catch { /* sem storage */ }
    return n;
  });

  return (
    <div ref={wrap} className="relative flex min-h-0 flex-1 flex-col bg-white">
      <div className="z-10 flex shrink-0 items-center justify-end gap-1 bg-slate-800/90 px-3 py-2 text-sm text-white">
        <button className="rounded px-2 py-1 hover:bg-white/10 disabled:opacity-40" aria-label={t("score.textSmaller")} title={t("score.textSmaller")}
          disabled={size === 0} onClick={() => change(-1)}><span className="text-xs">A</span>−</button>
        <span className="w-12 text-center">{SIZES[size]}px</span>
        <button className="rounded px-2 py-1 hover:bg-white/10 disabled:opacity-40" aria-label={t("score.textBigger")} title={t("score.textBigger")}
          disabled={size === SIZES.length - 1} onClick={() => change(1)}><span className="text-base">A</span>+</button>
        <button className="ml-2 rounded px-2 py-1 hover:bg-white/10" aria-label={t("score.fullscreen")} onClick={() => wrap.current?.requestFullscreen?.()}>⛶</button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto bg-white">
        <div className="rich-text mx-auto max-w-3xl px-4 py-4 text-slate-900" style={{ fontSize: SIZES[size] }} dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}
