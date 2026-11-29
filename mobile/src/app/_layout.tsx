import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/lib/auth";
import { setOnUnauthorized } from "@/lib/api";
import { C } from "@/lib/ui";
import { useTranslate } from "@tolgee/react";
import { I18nProvider } from "@/i18n";

function Inner() {
  const { signOut } = useAuth();
  const { t } = useTranslate();
  useEffect(() => setOnUnauthorized(() => void signOut()), [signOut]);
  return (
    <Stack screenOptions={{ headerTintColor: C.primary, headerStyle: { backgroundColor: "#fff" }, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Screen name="index" options={{ title: t("common.appName") }} />
      <Stack.Screen name="signup" options={{ title: t("auth.signup.title") }} />
      <Stack.Screen name="forgot-password" options={{ title: t("auth.forgot.title") }} />
      <Stack.Screen name="profile" options={{ title: t("profile.title") }} />
      <Stack.Screen name="orchestras/[id]" options={{ title: t("orchestra.title") }} />
      <Stack.Screen name="orchestras/add-score" options={{ title: t("addScore.title"), presentation: "modal" }} />
      <Stack.Screen name="scores/[id]" options={{ title: t("score.title") }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return (
    <SafeAreaProvider>
      <I18nProvider>
      <AuthProvider>
        <QueryClientProvider client={qc}>
          <StatusBar style="dark" />
          <Inner />
        </QueryClientProvider>
      </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
