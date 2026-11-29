import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/lib/auth";
import { setOnUnauthorized } from "@/lib/api";
import { C } from "@/lib/ui";

function Inner() {
  const { signOut } = useAuth();
  useEffect(() => setOnUnauthorized(() => void signOut()), [signOut]);
  return (
    <Stack screenOptions={{ headerTintColor: C.primary, headerStyle: { backgroundColor: "#fff" }, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Screen name="index" options={{ title: "Estante Musical" }} />
      <Stack.Screen name="cadastro" options={{ title: "Criar conta" }} />
      <Stack.Screen name="esqueci-senha" options={{ title: "Esqueci minha senha" }} />
      <Stack.Screen name="perfil" options={{ title: "Meu perfil" }} />
      <Stack.Screen name="o/[id]" options={{ title: "Orquestra" }} />
      <Stack.Screen name="o/adicionar" options={{ title: "Nova partitura", presentation: "modal" }} />
      <Stack.Screen name="partitura/[id]" options={{ title: "Partitura" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <QueryClientProvider client={qc}>
          <StatusBar style="dark" />
          <Inner />
        </QueryClientProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
