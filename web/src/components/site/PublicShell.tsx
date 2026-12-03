"use client";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

/** Header + footer for the public pages (about, contact, terms, privacy). */
export default function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
