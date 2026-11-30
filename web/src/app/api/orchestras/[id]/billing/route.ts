import { route, json, requireMember, HttpError } from "@/lib/api";
import { getUser, one } from "@/lib/db";
import { billingEnabled, createCheckout, createPortal } from "@/lib/billing";

// POST { action: "checkout" | "portal" } -> { url }. Owner or admin.
// Without Stripe configured: 501 billingNotConfigured (the UI then offers contact by e-mail).
export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }, user) => {
  const { id } = await params;
  await requireMember(id, user.id, "manageOrchestra");
  if (!billingEnabled()) throw new HttpError(501, "billingNotConfigured");
  const { action } = (await req.json().catch(() => ({}))) as { action?: string };
  const o = await one<{ plan: string; stripe_customer_id: string | null }>(
    "SELECT plan, stripe_customer_id FROM orchestras WHERE id = $1", [id]);
  if (!o) throw new HttpError(404, "orchestraNotFound");
  const baseUrl = (process.env.APP_URL || process.env.NEXTAUTH_URL || new URL(req.url).origin).replace(/\/$/, "");
  if (action === "portal") {
    if (!o.stripe_customer_id) throw new HttpError(400, "billingNoSubscription");
    return json({ url: await createPortal(o.stripe_customer_id, `${baseUrl}/orchestras/${id}?tab=settings`) });
  }
  if (o.plan === "pro") throw new HttpError(409, "alreadyPro");
  return json({ url: await createCheckout({ id, customerId: o.stripe_customer_id, email: (await getUser(user.id))?.email ?? "", baseUrl }) });
});
