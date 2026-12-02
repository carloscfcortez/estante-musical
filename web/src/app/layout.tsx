import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "@/components/Providers";
import { getLocale, getServerT } from "@/i18n/server";
import { SITE_URL } from "@/lib/site";
import { GoogleTagManagerHead, GoogleTagManagerNoScript } from "@/components/GoogleTagManager";
import CookieConsent from "@/components/CookieConsent";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    metadataBase: new URL(SITE_URL),
    title: t("common.appName"),
    applicationName: t("common.appName"),
    keywords: t("meta.keywords"),
    openGraph: { type: "website", siteName: t("common.appName") },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
    description: t("meta.description"),
    manifest: "/manifest.webmanifest",
    icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: t("common.appName") },
  };
}
export const viewport: Viewport = { themeColor: "#4f46e5", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <GoogleTagManagerNoScript />
        <GoogleTagManagerHead />
        <Providers locale={locale}>
          {children}
          <CookieConsent />
        </Providers>
      </body>
    </html>
  );
}
