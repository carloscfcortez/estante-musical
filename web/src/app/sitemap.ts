import type { MetadataRoute } from "next";
import { LEGAL_UPDATED_AT, PUBLIC_PAGES } from "@/lib/site";
import { absoluteUrl, localizedPath } from "@/lib/seo";
import { PRICING_ENABLED } from "@/lib/features";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.filter((p) => PRICING_ENABLED || p.path !== "/pricing").map((p) => ({
    url: absoluteUrl(p.path),
    lastModified: LEGAL_UPDATED_AT,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
    alternates: {
      languages: {
        "pt-BR": absoluteUrl(localizedPath(p.path, "pt-BR")),
        en: absoluteUrl(localizedPath(p.path, "en")),
      },
    },
  }));
}
