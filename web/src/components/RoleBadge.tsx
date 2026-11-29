"use client";
import { useTranslate } from "@tolgee/react";
import { roleLabel } from "@/i18n/labels";

const STYLES: Record<string, string> = {
  owner: "bg-amber-100 text-amber-800",
  admin: "bg-indigo-100 text-indigo-700",
  librarian: "bg-emerald-100 text-emerald-700",
};

// Musicians are the default, so they get no badge unless `showMusician`.
export default function RoleBadge({ role, showMusician = false }: { role: string; showMusician?: boolean }) {
  const { t } = useTranslate();
  if (role === "musician" && !showMusician) return null;
  return <span className={`rounded px-2 py-0.5 text-xs ${STYLES[role] ?? "bg-slate-100 text-slate-600"}`}>{roleLabel(t, role)}</span>;
}
