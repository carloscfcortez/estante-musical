"use client";
import Link from "next/link";
import { use } from "react";
import Header from "@/components/Header";
import OrchestraSettings from "@/components/OrchestraSettings";
import { useTranslate } from "@tolgee/react";

export default function OrchestraSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useTranslate();
  return (
    <>
      <Header />
      <main className="mx-auto max-w-2xl space-y-4 p-4">
        <div>
          <Link href={`/orchestras/${id}`} className="text-xs text-slate-500 hover:underline">{t("orchestra.back")}</Link>
          <h1 className="text-2xl font-semibold">{t("settings.title")}</h1>
        </div>
        <OrchestraSettings id={id} />
      </main>
    </>
  );
}
