// Public site settings (SEO, footer, legal pages).
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://estantemusical.com").replace(/\/$/, "");
// ASSUMPTION: contact address not confirmed yet. Set NEXT_PUBLIC_CONTACT_EMAIL to change it.
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contato@estantemusical.com";
/** Last update of the terms and privacy policy (YYYY-MM-DD). */
export const LEGAL_UPDATED_AT = "2026-11-29";
/** While true, legal pages show a "draft, pending legal review" notice. */
export const LEGAL_IS_DRAFT = true;
/** Indexable public pages, used by the sitemap. */
export const PUBLIC_PAGES = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/signup", priority: 0.6, changeFrequency: "yearly" },
  { path: "/login", priority: 0.4, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
] as const;
