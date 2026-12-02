import { json, logRequest } from "@/lib/api";
import { verifyWebhook } from "@/lib/billing";
import { one } from "@/lib/db";
import { PRICING_ENABLED } from "@/lib/features";
import { setPlan } from "@/lib/subscription";

// Stripe webhook (Dashboard > Developers > Webhooks): https://<site>/api/billing/webhook
// Events: checkout.session.completed, customer.subscription.updated, customer.subscription.deleted.
type Obj = { id: string; customer?: string; subscription?: string; status?: string; metadata?: Record<string, string>; client_reference_id?: string };

export async function POST(req: Request) {
  const t0 = Date.now();
  if (!PRICING_ENABLED) return json({ error: "not found" }, 404);
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const payload = await req.text();
  if (!secret || !verifyWebhook(payload, req.headers.get("stripe-signature"), secret)) {
    logRequest(req, 400, t0, "bad signature");
    return json({ error: "invalid signature" }, 400);
  }
  const event = JSON.parse(payload) as { type: string; data: { object: Obj } };
  const obj = event.data.object;
  let orchestraId = obj.metadata?.orchestra_id ?? obj.client_reference_id;
  if (!orchestraId && obj.customer)
    orchestraId = (await one<{ id: string }>("SELECT id FROM orchestras WHERE stripe_customer_id = $1", [obj.customer]))?.id;

  if (orchestraId) {
    if (event.type === "checkout.session.completed")
      await setPlan(orchestraId, "pro", "stripe", { customerId: obj.customer, subscriptionId: obj.subscription });
    else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const active = event.type === "customer.subscription.updated" && ["active", "trialing", "past_due"].includes(obj.status ?? "");
      const cur = await one<{ plan_source: string | null }>("SELECT plan_source FROM orchestras WHERE id = $1", [orchestraId]);
      // never downgrade an orchestra that is Pro by hand or grandfathered
      if (cur?.plan_source === "stripe" || active)
        await setPlan(orchestraId, active ? "pro" : "free", active ? "stripe" : "default", { customerId: obj.customer, subscriptionId: active ? obj.id : null });
    }
  }
  logRequest(req, 200, t0, event.type);
  return json({ received: true });
}
