"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TolgeeProvider } from "@tolgee/react";
import { SessionProvider } from "next-auth/react";
import { useState } from "react";
import { MESSAGES, type Locale } from "@/i18n/config";
import { createTolgee } from "@/i18n/tolgee";

export default function Providers({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  const [tolgee] = useState(() => createTolgee(locale));
  return (
    <TolgeeProvider tolgee={tolgee} options={{ useSuspense: false }} ssr={{ language: locale, staticData: MESSAGES }}>
      <SessionProvider>
        <QueryClientProvider client={qc}>{children}</QueryClientProvider>
      </SessionProvider>
    </TolgeeProvider>
  );
}
