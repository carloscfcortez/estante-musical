"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTolgee, useTranslate } from "@tolgee/react";
import { errorMessage } from "@/lib/http";
import { formatBytes, usageRatio } from "@/lib/plans";
import { useBilling } from "@/lib/queries";
import { CONTACT_EMAIL } from "@/lib/site";
import type { OrchestraDetail } from "@/lib/types";

function Meter({ label, used, max, text }: { label: string; used: number; max: number; text: string }) {
  const ratio = usageRatio(used, max);
  const color = ratio >= 1 ? "bg-red-500" : ratio >= 0.8 ? "bg-amber-500" : "bg-indigo-500";
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="text-slate-600">{label}</span><span className="font-medium tabular-nums">{text}</span></div>
      {max > 0 && (
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={label}
          aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(used, max)}>
          <div className={`h-full ${color}`} style={{ width: `${Math.max(ratio * 100, used > 0 ? 2 : 0)}%` }} />
        </div>
      )}
    </div>
  );
}

/** "Plan and usage" card in the orchestra settings. */
export default function PlanUsage({ o }: { o: OrchestraDetail }) {
  const { t } = useTranslate();
  const locale = useTolgee(["language"]).getLanguage() ?? "pt-BR";
  const sp = useSearchParams();
  const billing = useBilling(o.id);
  const [err, setErr] = useState("");
  const { plan, source, limits, usage } = o.plan;
  const seats = usage.members + usage.invites;
  const near = plan === "free" && (usageRatio(seats, limits.maxMembers) >= 0.8 || usageRatio(usage.storageBytes, limits.maxStorageBytes) >= 0.8);
  const canManage = o.permissions.manageOrchestra;
  const returned = sp.get("billing");

  const go = async (action: "checkout" | "portal") => {
    setErr("");
    try { window.location.href = (await billing.mutateAsync(action)).url; }
    catch (e) { setErr(await errorMessage(e, t)); }
  };

  const fmt = (used: number, max: number, f: (n: number) => string) =>
    max === 0 ? t("plan.unlimited", { used: f(used) }) : t("plan.usage", { used: f(used), max: f(max) });

  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{t("plan.title")}</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${plan === "pro" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}>
          {t(`plan.${plan}`)}
        </span>
      </div>
      {returned === "success" && <p className="text-sm text-emerald-700">{t("plan.billingSuccess")}</p>}
      {returned === "cancel" && <p className="text-sm text-slate-500">{t("plan.billingCancel")}</p>}
      {plan === "pro" && source !== "default" && <p className="text-sm text-slate-500">{t(`plan.source.${source}`)}</p>}

      <Meter label={t("plan.members")} used={seats} max={limits.maxMembers} text={fmt(seats, limits.maxMembers, String)} />
      <Meter label={t("plan.storage")} used={usage.storageBytes} max={limits.maxStorageBytes}
        text={fmt(usage.storageBytes, limits.maxStorageBytes, (n) => formatBytes(n, locale))} />
      <p className="text-xs text-slate-500">{t("plan.linksUnlimited")}</p>
      {near && <p className="text-sm text-amber-700">{t("plan.nearLimit")}</p>}
      {err && <p className="text-sm text-red-600">{err}</p>}

      <div className="flex flex-wrap gap-2 pt-1">
        {canManage && plan === "free" && (o.billing
          ? <button className="btn-primary" disabled={billing.isPending} onClick={() => go("checkout")}>{t("plan.upgrade")}</button>
          : <a className="btn-primary" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Estante Musical Pro: ${o.name}`)}`}>{t("plan.contactUpgrade")}</a>)}
        {canManage && source === "stripe" && o.billing &&
          <button className="btn-ghost" disabled={billing.isPending} onClick={() => go("portal")}>{t("plan.manage")}</button>}
        <Link href="/pricing" className="btn-ghost">{t("plan.seePlans")}</Link>
        <Link href="/donate" className="btn-ghost text-rose-700">♥ {t("common.supportProject")}</Link>
      </div>
    </section>
  );
}
