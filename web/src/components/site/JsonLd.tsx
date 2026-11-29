import { getLocale, getServerT } from "@/i18n/server";
import { absoluteUrl, languageAlternates, localizedPath } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";

/** Home page head extras: canonical + hreflang links and structured data (organization, website, app, FAQ). */
export default async function HomeJsonLd() {
  const t = await getServerT();
  const locale = await getLocale();
  const faq = ["1", "2", "3", "4"];
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: t("common.appName"),
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
        email: CONTACT_EMAIL,
        contactPoint: { "@type": "ContactPoint", email: CONTACT_EMAIL, contactType: "customer support", availableLanguage: ["Portuguese", "English"] },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: t("common.appName"),
        inLanguage: locale,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        name: t("common.appName"),
        url: SITE_URL,
        description: t("meta.homeDescription"),
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web, Android, iOS",
        inLanguage: ["pt-BR", "en"],
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((n) => ({
          "@type": "Question",
          name: t(`landing.faq.q${n}`),
          acceptedAnswer: { "@type": "Answer", text: t(`landing.faq.a${n}`) },
        })),
      },
    ],
  };
  return (
    <>
      {/* React hoists these <link> tags into <head>. */}
      <link rel="canonical" href={absoluteUrl(localizedPath("/", locale))} />
      {Object.entries(languageAlternates("/")).map(([lang, href]) => (
        <link key={lang} rel="alternate" hrefLang={lang} href={href} />
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    </>
  );
}
