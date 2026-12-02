import { Text, View } from "react-native";
import { useTolgee, useTranslate } from "@tolgee/react";
import type { PlanInfo } from "@/lib/types";
import { C, s } from "@/lib/ui";

// Same rules as web/src/lib/plans.ts (formatBytes, usageRatio). Kept small on purpose: the app only
// shows usage; changing plan happens on the website (store rules for in-app purchases).
const ratio = (used: number, max: number) => (max === 0 ? 0 : Math.min(used / max, 1));
function formatBytes(bytes: number, locale: string) {
  const mb = bytes / (1024 * 1024);
  const nf = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: n < 10 ? 1 : 0 }).format(n);
  return mb >= 1024 ? `${nf(mb / 1024)} GB` : `${nf(mb)} MB`;
}

function Meter({ label, used, max, text }: { label: string; used: number; max: number; text: string }) {
  const r = ratio(used, max);
  const color = r >= 1 ? "#ef4444" : r >= 0.8 ? "#f59e0b" : C.primary;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={s.muted}>{label}</Text>
        <Text style={{ fontSize: 13, color: C.text, fontWeight: "500" }}>{text}</Text>
      </View>
      {max > 0 && (
        <View style={{ height: 8, borderRadius: 4, backgroundColor: C.border, overflow: "hidden" }}>
          <View style={{ height: 8, width: `${Math.max(r * 100, used > 0 ? 2 : 0)}%`, backgroundColor: color }} />
        </View>
      )}
    </View>
  );
}

export default function PlanUsage({ info }: { info: PlanInfo }) {
  const { t } = useTranslate();
  const locale = useTolgee(["language"]).getLanguage() ?? "pt-BR";
  const { plan, source, limits, usage } = info;
  const seats = usage.members + usage.invites;
  const fmt = (used: number, max: number, f: (n: number) => string) =>
    max === 0 ? t("plan.unlimited", { used: f(used) }) : t("plan.usage", { used: f(used), max: f(max) });
  const near = plan === "free" && (ratio(seats, limits.maxMembers) >= 0.8 || ratio(usage.storageBytes, limits.maxStorageBytes) >= 0.8);
  return (
    <View style={s.card}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={s.h2}>{t("plan.title")}</Text>
        <Text style={[s.badge, plan === "pro" ? { backgroundColor: C.primary, color: "#fff" } : { backgroundColor: C.border, color: C.text }]}>{t(`plan.${plan}`)}</Text>
      </View>
      {plan === "pro" && source !== "default" && <Text style={s.muted}>{t(`plan.source.${source}`)}</Text>}
      <Meter label={t("plan.members")} used={seats} max={limits.maxMembers} text={fmt(seats, limits.maxMembers, String)} />
      <Meter label={t("plan.storage")} used={usage.storageBytes} max={limits.maxStorageBytes}
        text={fmt(usage.storageBytes, limits.maxStorageBytes, (n) => formatBytes(n, locale))} />
      <Text style={[s.muted, { fontSize: 12 }]}>{t("plan.linksUnlimited")}</Text>
      {near && <Text style={{ fontSize: 13, color: "#b45309" }}>{t("plan.nearLimit")}</Text>}
      {plan === "free" && <Text style={[s.muted, { fontSize: 12 }]}>{t("plan.changeOnWeb")}</Text>}
    </View>
  );
}
