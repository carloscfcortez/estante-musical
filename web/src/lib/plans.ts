// Plans and limits. Pure module (no database), shared by the API, the pricing page and tests.
// Every limit can be changed with an environment variable; 0 means "unlimited".
export const PLANS = ["free", "pro"] as const;
export type Plan = (typeof PLANS)[number];
export const isPlan = (p: unknown): p is Plan => typeof p === "string" && (PLANS as readonly string[]).includes(p);

/** How an orchestra got its plan: default free, kept from before plans existed, set by hand, or paid. */
export type PlanSource = "default" | "grandfathered" | "manual" | "stripe";

export type PlanLimits = {
  /** Free orchestras one person can create (counted per owner). Only checked on the free plan. */
  maxOwnedOrchestras: number;
  /** Members + pending e-mail invites. */
  maxMembers: number;
  /** Uploaded PDFs, in bytes. Drive and website links never count. */
  maxStorageBytes: number;
};

const MB = 1024 * 1024;

function num(env: Record<string, string | undefined>, name: string, fallback: number) {
  const v = env[name];
  if (v === undefined || v.trim() === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function planLimits(plan: Plan, env: Record<string, string | undefined> = process.env): PlanLimits {
  if (plan === "pro")
    return {
      maxOwnedOrchestras: 0,
      maxMembers: num(env, "PLAN_PRO_MAX_MEMBERS", 0),
      maxStorageBytes: num(env, "PLAN_PRO_STORAGE_MB", 20 * 1024) * MB,
    };
  return {
    maxOwnedOrchestras: num(env, "PLAN_FREE_MAX_OWNED_ORCHESTRAS", 1),
    maxMembers: num(env, "PLAN_FREE_MAX_MEMBERS", 30),
    maxStorageBytes: num(env, "PLAN_FREE_STORAGE_MB", 1024) * MB,
  };
}

/** true when `current + adding` stays within `limit` (0 = unlimited). */
export const fits = (limit: number, current: number, adding: number) => limit === 0 || current + adding <= limit;

export type PlanUsage = { members: number; invites: number; storageBytes: number; pdfs: number };

export type PlanInfo = { plan: Plan; source: PlanSource; limits: PlanLimits; usage: PlanUsage };

/** Share of a limit in use, 0..1 (0 when unlimited). */
export const usageRatio = (used: number, limit: number) => (limit === 0 ? 0 : Math.min(used / limit, 1));

/** "350 MB", "1 GB", "1,5 GB" (pt-BR decimal comma). */
export function formatBytes(bytes: number, locale = "pt-BR") {
  const mb = bytes / (1024 * 1024);
  const nf = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: n < 10 ? 1 : 0 }).format(n);
  return mb >= 1024 ? `${nf(mb / 1024)} GB` : `${nf(mb)} MB`;
}
