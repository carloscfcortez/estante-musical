import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/lib/auth";
import { setOnUnauthorized } from "@/lib/api";
import { C } from "@/lib/ui";
import { useTranslate } from "@tolgee/react";
import { I18nProvider } from "@/i18n";

function Inner() {
  const { signOut, token, ready } = useAuth();
  const { t } = useTranslate();
  const qc = useQueryClient();
  const hadToken = useRef(false);
  useEffect(() => setOnUnauthorized(() => void signOut()), [signOut]);

  // Ao sair (ou quando a API responde 401): limpa o cache e volta para a tela de login, sem telas antigas na pilha.
  useEffect(() => {
    if (!ready) return;
    if (token) { hadToken.current = true; return; }
    if (!hadToken.current) return;
    hadToken.current = false;
    qc.clear();
    if (router.canDismiss()) router.dismissAll();
    router.replace("/");
  }, [token, ready, qc]);
  return (
    <Stack screenOptions={{ headerTintColor: C.primary, headerStyle: { backgroundColor: "#fff" }, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Screen name="index" options={{ title: t("common.appName") }} />
      <Stack.Screen name="signup" options={{ title: t("auth.signup.title") }} />
      <Stack.Screen name="forgot-password" options={{ title: t("auth.forgot.title") }} />
      <Stack.Screen name="profile" options={{ title: t("profile.title") }} />
      <Stack.Screen name="orchestras/[id]" options={{ title: t("orchestra.title") }} />
      <Stack.Screen name="orchestras/add-score" options={{ title: t("addScore.title"), presentation: "modal" }} />
      <Stack.Screen name="scores/[id]" options={{ title: t("score.title") }} />
      <Stack.Screen name="scores/details" options={{ title: t("editScore.title"), presentation: "modal" }} />
      <Stack.Screen name="orchestras/collections" options={{ title: t("collections.manage"), presentation: "modal" }} />
      <Stack.Screen name="orchestras/collection-scores" options={{ title: t("collections.addScores"), presentation: "modal" }} />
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
