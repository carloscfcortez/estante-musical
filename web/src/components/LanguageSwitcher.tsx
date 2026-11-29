"use client";
import { useTolgee, useTranslate } from "@tolgee/react";
import { useRouter } from "next/navigation";
import { isLocale, LOCALE_COOKIE, LOCALES } from "@/i18n/config";

// Language picker. The choice is saved in a cookie (read by the server for the
// first render and by the API for e-mails) and applied right away.
export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const tolgee = useTolgee(["language"]);
  const { t } = useTranslate();
  const router = useRouter();
  return (
    <select
      aria-label={t("language.label")}
      className={`rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-slate-600 ${className}`}
      value={tolgee.getLanguage()}
      onChange={async (e) => {
        const l = e.target.value;
        if (!isLocale(l)) return;
        document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
        document.documentElement.lang = l;
        await tolgee.changeLanguage(l);
        router.refresh(); // server-rendered bits (page title) follow the new language
      }}
    >
      {LOCALES.map((l) => <option key={l} value={l}>{t(`language.${l}`)}</option>)}
    </select>
  );
}
