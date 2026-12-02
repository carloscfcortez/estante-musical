"use client";
import { use, useEffect, useState } from "react";
import { useTolgee, useTranslate } from "@tolgee/react";
import RichTextEditor from "@/components/RichTextEditor";
import { toLocale } from "@/i18n/config";

declare global {
  interface Window {
    __EDITOR_HTML?: string;
    ReactNativeWebView?: { postMessage: (msg: string) => void };
  }
}

// Editor de texto formatado usado pelo app mobile dentro de uma WebView (mesmo editor do web).
// O app injeta o conteúdo inicial em window.__EDITOR_HTML; cada mudança volta por postMessage:
// { type: "change", html }. Não precisa de login: nada é lido nem salvo aqui, quem salva é o app.
export default function EmbedEditor({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = use(searchParams);
  const tolgee = useTolgee();
  const { t } = useTranslate();
  const [initial, setInitial] = useState<string | null>(null);
  useEffect(() => {
    const l = toLocale(lang);
    if (l && l !== tolgee.getLanguage()) tolgee.changeLanguage(l);
  }, [lang, tolgee]);
  useEffect(() => {
    setInitial(window.__EDITOR_HTML ?? "");
    window.ReactNativeWebView?.postMessage(JSON.stringify({ type: "ready" }));
  }, []);
  if (initial === null) return null;
  return (
    <div className="flex h-[100dvh] flex-col bg-white">
      <RichTextEditor value={initial} placeholder={t("addScore.textPlaceholder")} className="min-h-0 flex-1 rounded-none border-0 focus-within:ring-0"
        onChange={(html) => window.ReactNativeWebView?.postMessage(JSON.stringify({ type: "change", html }))} />
    </div>
  );
}
