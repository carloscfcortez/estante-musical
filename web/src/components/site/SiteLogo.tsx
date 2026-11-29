"use client";
import Link from "next/link";
import { useTranslate } from "@tolgee/react";

export default function SiteLogo({ className = "" }: { className?: string }) {
  const { t } = useTranslate();
  return (
    <Link href="/" className={`flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-lg text-white" aria-hidden>♪</span>
      {t("common.appName")}
    </Link>
  );
}
