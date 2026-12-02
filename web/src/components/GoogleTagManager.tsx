import Script from "next/script";
import { CONSENT_DEFAULT_SCRIPT } from "@/lib/consent";

// Google Tag Manager (GA4 is configured inside GTM). Loads only in production and with NEXT_PUBLIC_GTM_ID set.
// Consent Mode v2: analytics_storage starts "denied" and only becomes "granted" after the visitor
// accepts the cookie banner (see CookieConsent), so GA4 sends cookieless pings until then.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;
export const GTM_ENABLED = !!GTM_ID && process.env.NODE_ENV === "production";

export function GoogleTagManagerHead() {
  if (!GTM_ENABLED) return null;
  return (
    <>
      <Script id="consent-default" strategy="beforeInteractive">
        {CONSENT_DEFAULT_SCRIPT}
      </Script>
      <Script id="gtm" strategy="afterInteractive">
        {`gtag('js',new Date());
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(GTM_ID)});`}
      </Script>
    </>
  );
}

// Fallback for browsers without JavaScript (goes at the start of <body>).
export function GoogleTagManagerNoScript() {
  if (!GTM_ENABLED) return null;
  return (
    <noscript>
      <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
    </noscript>
  );
}
