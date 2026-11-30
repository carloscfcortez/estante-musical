import Script from "next/script";

// Google Tag Manager (GA4 é configurado dentro do GTM). Só carrega em produção e com NEXT_PUBLIC_GTM_ID definido.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;
const enabled = !!GTM_ID && process.env.NODE_ENV === "production";

export function GoogleTagManagerHead() {
  if (!enabled) return null;
  return (
    <Script id="gtm" strategy="afterInteractive">
      {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(GTM_ID)});`}
    </Script>
  );
}

// Fallback para navegador sem JavaScript (vai logo no início do <body>).
export function GoogleTagManagerNoScript() {
  if (!enabled) return null;
  return (
    <noscript>
      <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
    </noscript>
  );
}
