import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { getLocale, getServerT } from "@/i18n/server";
import { SITE_URL } from "./site";

// The language comes from a cookie, so the same path serves both languages.
// "?lang=en" (handled in middleware.ts) gives search engines a URL for the English version.
export const localizedPath = (path: string, locale: Locale) => (locale === "en" ? `${path}?lang=en` : path);
export const absoluteUrl = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;

// Absolute URLs: Next drops the query string of a relative "/?lang=en".
export const languageAlternates = (path: string) => ({
  "pt-BR": absoluteUrl(localizedPath(path, "pt-BR")),
  en: absoluteUrl(localizedPath(path, "en")),
  "x-default": absoluteUrl(path),
});

/** Title, description, canonical, hreflang, Open Graph and Twitter tags of a public page. */
export async function pageMetadata(path: string, titleKey: string, descriptionKey: string): Promise<Metadata> {
  const t = await getServerT();
  const locale = await getLocale();
  const title = t(titleKey);
  const description = t(descriptionKey);
  const url = absoluteUrl(localizedPath(path, locale));
  return {
    title: { absolute: title },
    description,
    // Next turns any "/?query" URL into the bare origin, so the home page's canonical and
    // hreflang links are rendered by <HomeJsonLd /> instead.
    alternates: path === "/" ? undefined : { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type: "website",
      siteName: t("common.appName"),
      title,
      description,
      url,
      locale: locale === "en" ? "en_US" : "pt_BR",
      alternateLocale: locale === "en" ? ["pt_BR"] : ["en_US"],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
