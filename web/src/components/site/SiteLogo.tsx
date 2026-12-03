"use client";
import Link from "next/link";
import { useTranslate } from "@tolgee/react";
import BrandMark from "@/components/BrandMark";

export default function SiteLogo({ className = "" }: { className?: string }) {
  const { t } = useTranslate();
  return (
    <Link href="/" className={`flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold tracking-tight ${className}`}>
      <BrandMark size={32} />
      {t("common.appName")}
    </Link>
  );
}
