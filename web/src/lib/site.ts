// Public site settings (SEO, footer, legal pages).
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://estantemusical.com"
).replace(/\/$/, "");
// Contact address shown on the site. Override with NEXT_PUBLIC_CONTACT_EMAIL.
export const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || "carlos.cfcortez@gmail.com";
// Public TestFlight link (https://testflight.apple.com/join/...). Empty: "request access" opens an e-mail to CONTACT_EMAIL.
export const TESTFLIGHT_URL = process.env.NEXT_PUBLIC_TESTFLIGHT_URL || "";
// WhatsApp number (digits only, with country code) that receives iOS beta access requests.
// ASSUMPTION: Carlos wrote "+4374357164"; read as a Canadian number (+1 437 435 7164).
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "14374357164").replace(/\D/g, "");
// Plans and donations (see README "Planos e doações").
/** Pro price shown on /pricing, e.g. "R$ 19,90". Empty: "Contact us". */
export const PRO_PRICE = process.env.NEXT_PUBLIC_PRO_PRICE || "";
/** Donation checkout link (Stripe Payment Link, Mercado Pago, PayPal...). Empty: hidden. */
export const DONATION_URL = process.env.NEXT_PUBLIC_DONATION_URL || "";
/** Pix key shown on /donate. Empty: hidden. */
export const PIX_KEY = process.env.NEXT_PUBLIC_PIX_KEY || "";
/** Last update of the terms and privacy policy (YYYY-MM-DD). */
export const LEGAL_UPDATED_AT = "2026-11-29";
/** While true, legal pages show a "draft, pending legal review" notice. */
export const LEGAL_IS_DRAFT = false;
/** Indexable public pages, used by the sitemap. */
export const PUBLIC_PAGES = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/pricing", priority: 0.6, changeFrequency: "monthly" },
  { path: "/donate", priority: 0.4, changeFrequency: "yearly" },
  { path: "/signup", priority: 0.6, changeFrequency: "yearly" },
  { path: "/login", priority: 0.4, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
] as const;
