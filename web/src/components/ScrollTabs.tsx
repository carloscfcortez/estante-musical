"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Abas com rolagem horizontal (como as "scrollable tabs" do MUI): o texto não quebra,
// setas aparecem nas bordas quando há abas escondidas e a aba ativa fica sempre visível.
export default function ScrollTabs<T extends string>({ tabs, active, onChange, label }: {
  tabs: { key: T; label: string }[]; active: T; onChange: (k: T) => void; label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, tabs.length]);

  // traz a aba ativa para a área visível
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [active]);

  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.7, behavior: "smooth" });
  const arrow = "absolute top-0 bottom-px z-10 flex w-8 items-center text-slate-500 hover:text-slate-800";

  return (
    <div className="relative border-b border-slate-200">
      {edges.left && (
        <button type="button" aria-label="‹" onClick={() => scroll(-1)} className={`${arrow} left-0 justify-start bg-gradient-to-r from-slate-50 via-slate-50 to-transparent`}>‹</button>
      )}
      <div ref={ref} role="tablist" aria-label={label} onScroll={update}
        className="flex gap-5 overflow-x-auto whitespace-nowrap text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((tb) => (
          <button key={tb.key} role="tab" aria-selected={active === tb.key} onClick={() => onChange(tb.key)}
            className={`shrink-0 border-b-2 px-1 pb-2 ${active === tb.key ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {tb.label}
          </button>
        ))}
      </div>
      {edges.right && (
        <button type="button" aria-label="›" onClick={() => scroll(1)} className={`${arrow} right-0 justify-end bg-gradient-to-l from-slate-50 via-slate-50 to-transparent`}>›</button>
      )}
    </div>
  );
}
