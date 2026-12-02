// Feature flags. NEXT_PUBLIC_* so the same value is read by the server and the browser bundle.
// Changing a flag needs a restart (dev) or a new build/deploy (production).

/** Plans Free/Pro: limits, /pricing, usage card, Stripe. Off by default. */
export const PRICING_ENABLED = process.env.NEXT_PUBLIC_PRICING_ENABLED === "true";
