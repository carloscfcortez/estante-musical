import crypto from "node:crypto";
import { PRICING_ENABLED } from "./features";

// Stripe (optional). Without STRIPE_SECRET_KEY and STRIPE_PRO_PRICE_ID the Pro plan is only set by hand
// (`npm run plan:set`). Uses the Stripe REST API directly, so there is no SDK to install.
const API = "https://api.stripe.com/v1";

export const billingEnabled = () => PRICING_ENABLED && !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRO_PRICE_ID);

async function stripe<T>(path: string, form: Record<string, string>): Promise<T> {
  const res = await fetch(`${API}/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
  });
  const body = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`stripe ${path} ${res.status}: ${body.error?.message ?? "error"}`);
  return body;
}

/** Monthly Pro subscription for one orchestra. Returns the Stripe Checkout URL. */
export async function createCheckout(o: { id: string; customerId: string | null; email: string; baseUrl: string }) {
  const back = `${o.baseUrl}/orchestras/${o.id}?tab=settings`;
  const s = await stripe<{ url: string }>("checkout/sessions", {
    mode: "subscription",
    "line_items[0][price]": process.env.STRIPE_PRO_PRICE_ID!,
    "line_items[0][quantity]": "1",
    client_reference_id: o.id,
    "metadata[orchestra_id]": o.id,
    "subscription_data[metadata][orchestra_id]": o.id,
    success_url: `${back}&billing=success`,
    cancel_url: `${back}&billing=cancel`,
    allow_promotion_codes: "true",
    ...(o.customerId ? { customer: o.customerId } : { customer_email: o.email }),
  });
  return s.url;
}

/** Stripe customer portal (change card, cancel). */
export async function createPortal(customerId: string, returnUrl: string) {
  return (await stripe<{ url: string }>("billing_portal/sessions", { customer: customerId, return_url: returnUrl })).url;
}

/** Checks the Stripe-Signature header (HMAC-SHA256 of "timestamp.payload", 5 minute tolerance). */
export function verifyWebhook(payload: string, header: string | null, secret: string, now = Date.now()) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]).filter((p) => p.length === 2));
  const signatures = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  const t = Number(parts.t);
  if (!t || Math.abs(now / 1000 - t) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  return signatures.some((s) => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}
