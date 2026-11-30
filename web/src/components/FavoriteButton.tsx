"use client";
import { useTranslate } from "@tolgee/react";
import { useToggleFavorite } from "@/lib/queries";

// Estrela de favorito (uma por partitura, por usuário).
export default function FavoriteButton({ scoreId, orchestraId, favorite, withLabel = false }: {
  scoreId: string; orchestraId: string; favorite: boolean; withLabel?: boolean;
}) {
  const { t } = useTranslate();
  const toggle = useToggleFavorite(orchestraId);
  const on = toggle.isPending ? !favorite : favorite;
  const label = on ? t("favorites.remove") : t("favorites.add");
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      disabled={toggle.isPending}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle.mutate({ id: scoreId, favorite: !favorite }); }}
      className={withLabel ? "btn-ghost" : "shrink-0 rounded-full p-1.5 hover:bg-amber-50"}
    >
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${on ? "fill-amber-400 stroke-amber-500" : "fill-none stroke-slate-400"}`} strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9z" />
      </svg>
      {withLabel && <span>{on ? t("favorites.saved") : t("favorites.add")}</span>}
    </button>
  );
}
