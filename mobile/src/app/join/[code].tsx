import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useTranslate } from "@tolgee/react";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { setPendingInvite } from "@/lib/pendingInvite";
import { useJoinOrchestra } from "@/lib/queries";
import { Button, s } from "@/lib/ui";

// partituras://join/<code>. Logged in: joins and opens the orchestra.
// Logged out: keeps the code; the home screen joins right after login or signup.
export default function JoinScreen() {
  const { t } = useTranslate();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { token, ready } = useAuth();
  const join = useJoinOrchestra();
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!ready || !code) return;
    const c = String(code).trim().toUpperCase();
    if (!token) {
      setPendingInvite(c).then(() => router.replace("/"));
      return;
    }
    join.mutateAsync(c)
      .then((r) => router.replace({ pathname: "/orchestras/[id]", params: { id: r.id } }))
      .catch(async (e) => setErr(await errorMessage(e, t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, token, code]);

  return (
    <View style={[s.screen, s.pad, { justifyContent: "center", alignItems: "center" }]}>
      <Stack.Screen options={{ title: t("common.appName") }} />
      {err ? (
        <>
          <Text style={s.error}>{err}</Text>
          <Button title={t("join.goHome")} onPress={() => router.replace("/")} />
        </>
      ) : (
        <>
          <ActivityIndicator />
          <Text style={s.muted}>{t("join.joining")}</Text>
        </>
      )}
    </View>
  );
}
