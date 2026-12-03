import { HttpError } from "./api";
import { one, sql } from "./db";
import { fits, isPlan, planLimits, type Plan, type PlanInfo, type PlanSource } from "./plans";
import { PRICING_ENABLED } from "./features";
import { ensureInvites } from "./invites";
import { pdfSize } from "./storage";

// Server side of the plans: reads the orchestra's plan and usage, and blocks actions over the limit.
// Errors use stable codes (errors.plan* in i18n/*/*.json) so web and app show translated messages.

export async function getPlan(orchestraId: string): Promise<{ plan: Plan; source: PlanSource }> {
  const r = await one<{ plan: string; plan_source: string | null }>("SELECT plan, plan_source FROM orchestras WHERE id = $1", [orchestraId]);
  if (!r) throw new HttpError(404, "orchestraNotFound");
  return { plan: isPlan(r.plan) ? r.plan : "free", source: (r.plan_source as PlanSource | null) ?? "default" };
}

async function memberCount(orchestraId: string) {
  const r = await one<{ members: number; invites: number }>(
    `SELECT (SELECT COUNT(*)::int FROM memberships WHERE orchestra_id = $1) AS members,
            (SELECT COUNT(*)::int FROM orchestra_invites WHERE orchestra_id = $1) AS invites`,
    [orchestraId]);
  return { members: r?.members ?? 0, invites: r?.invites ?? 0 };
}

// PDFs uploaded before file_size existed have no size yet: read it from storage a few at a time.
async function backfillSizes(orchestraId: string) {
  const rows = await sql<{ id: string; file_key: string }>(
    "SELECT id, file_key FROM scores WHERE orchestra_id = $1 AND file_key IS NOT NULL AND file_size IS NULL LIMIT 50", [orchestraId]);
  await Promise.all(rows.map(async (r) => {
    const size = await pdfSize(r.file_key).catch(() => null);
    if (size !== null) await sql("UPDATE scores SET file_size = $1 WHERE id = $2", [size, r.id]);
  }));
}

export async function storageUsed(orchestraId: string) {
  await backfillSizes(orchestraId);
  const r = await one<{ bytes: string | null; pdfs: number }>(
    "SELECT COALESCE(SUM(file_size), 0)::text AS bytes, COUNT(*)::int AS pdfs FROM scores WHERE orchestra_id = $1 AND file_key IS NOT NULL",
    [orchestraId]);
  return { storageBytes: Number(r?.bytes ?? 0), pdfs: r?.pdfs ?? 0 };
}

export async function planInfo(orchestraId: string): Promise<PlanInfo> {
  const { plan, source } = await getPlan(orchestraId);
  await ensureInvites();
  const [m, s] = await Promise.all([memberCount(orchestraId), storageUsed(orchestraId)]);
  return { plan, source, limits: planLimits(plan), usage: { ...m, ...s } };
}

/** Before creating an orchestra: free orchestras owned by this person. */
export async function assertCanCreateOrchestra(userId: string) {
  if (!PRICING_ENABLED) return;
  const { maxOwnedOrchestras } = planLimits("free");
  const r = await one<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM memberships m JOIN orchestras o ON o.id = m.orchestra_id
     WHERE m.user_id = $1 AND m.role = 'owner' AND o.plan = 'free'`, [userId]);
  if (!fits(maxOwnedOrchestras, r?.n ?? 0, 1)) throw new HttpError(403, "planOrchestraLimit", { max: maxOwnedOrchestras });
}

/** Before adding a member or an e-mail invite. */
export async function assertCanAddMembers(orchestraId: string, adding = 1) {
  if (!PRICING_ENABLED) return;
  const { plan } = await getPlan(orchestraId);
  const { maxMembers } = planLimits(plan);
  if (maxMembers === 0) return;
  await ensureInvites();
  const { members, invites } = await memberCount(orchestraId);
  if (!fits(maxMembers, members + invites, adding)) throw new HttpError(403, "planMemberLimit", { max: maxMembers });
}

/** Before saving an uploaded PDF. */
export async function assertCanUpload(orchestraId: string, bytes: number) {
  if (!PRICING_ENABLED) return;
  const { plan } = await getPlan(orchestraId);
  const { maxStorageBytes } = planLimits(plan);
  if (maxStorageBytes === 0) return;
  const { storageBytes } = await storageUsed(orchestraId);
  if (!fits(maxStorageBytes, storageBytes, bytes))
    throw new HttpError(403, "planStorageLimit", { maxMb: Math.round(maxStorageBytes / (1024 * 1024)) });
}

export async function setPlan(orchestraId: string, plan: Plan, source: PlanSource, stripe?: { customerId?: string | null; subscriptionId?: string | null }) {
  await sql(
    `UPDATE orchestras SET plan = $2, plan_source = $3, plan_updated_at = now(),
       stripe_customer_id = COALESCE($4, stripe_customer_id), stripe_subscription_id = $5
     WHERE id = $1`,
    [orchestraId, plan, source, stripe?.customerId ?? null, plan === "pro" ? stripe?.subscriptionId ?? null : null]);
}
