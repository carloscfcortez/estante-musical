"use client";
import { use, useEffect } from "react";
import { useTolgee } from "@tolgee/react";
import ScoreView from "@/components/ScoreView";
import { toLocale } from "@/i18n/config";

// Usado pelo app mobile dentro de uma WebView. O token chega por window.__API_TOKEN;
// o idioma do app chega em ?lang=.
export default function EmbedScore({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lang?: string }> }) {
  const { id } = use(params);
  const { lang } = use(searchParams);
  const tolgee = useTolgee();
  useEffect(() => {
    const l = toLocale(lang);
    if (l && l !== tolgee.getLanguage()) tolgee.changeLanguage(l);
  }, [lang, tolgee]);
  return <div className="flex h-[100dvh] flex-col"><ScoreView scoreId={id} embedded /></div>;
}
