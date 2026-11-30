import { Link, router, Stack } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import Login from "@/components/Login";
import Splash from "@/components/Splash";
import { errorMessage } from "@/lib/api";
import { useCreateOrchestra, useHome, useJoinOrchestra, useMe, useOrchestras } from "@/lib/queries";
import { Button, C, Card, Input, s } from "@/lib/ui";
import { ROLE_COLORS } from "@/lib/roles";
import { useTranslate } from "@tolgee/react";
import { roleLabel } from "@/i18n/labels";
import { takePendingInvite } from "@/lib/pendingInvite";
import HomeSections from "@/components/HomeSections";

export default function Home() {
  const { token, ready } = useAuth();
  // Abertura e login ocupam a tela inteira (sem a barra de título), com o logo centralizado.
  // O Dashboard liga a barra de novo (headerShown: true), senão ela continua escondida depois do login.
  if (!ready) return <><Stack.Screen options={{ headerShown: false }} /><Splash /></>;
  if (!token) return <><Stack.Screen options={{ headerShown: false }} /><Login /></>;
  return <Dashboard />;
}

function Dashboard() {
  const { t } = useTranslate();
  const { data: me } = useMe();
  const { data: list, isLoading, refetch, isRefetching } = useOrchestras();
  const home = useHome();
  const create = useCreateOrchestra();
  const join = useJoinOrchestra();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);

  // Opened an invite link before logging in / signing up: join now.
  useEffect(() => {
    takePendingInvite().then((pending) => {
      if (!pending) return;
      join.mutateAsync(pending)
        .then((r) => router.push({ pathname: "/orchestras/[id]", params: { id: r.id } }))
        .catch(async (e) => setErr(await errorMessage(e, t)));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Stack.Screen options={{ headerShown: true, headerRight: () => <Link href="/profile" style={{ color: C.primary, fontWeight: "600" }}>{t("common.profile")}</Link> }} />
      {me && !me.instrument && (
        <Pressable onPress={() => router.push("/profile")} style={[s.card, { backgroundColor: "#eef2ff", borderColor: "#c7d2fe" }]}>
          <Text style={{ color: "#3730a3" }}>{t("dashboard.setInstrumentApp")}</Text>
        </Pressable>
      )}
      {list?.length ? <HomeSections manyOrchestras={list.length > 1} /> : null}
      <Text style={s.h2}>{t("dashboard.myOrchestras")}</Text>
      {isLoading ? <ActivityIndicator /> : list?.length ? list.map((o) => (
        <Pressable key={o.id} onPress={() => router.push({ pathname: "/orchestras/[id]", params: { id: o.id, name: o.name } })}>
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={s.h2}>{o.name}</Text>
              {o.role !== "musician" && <Text style={[s.badge, { backgroundColor: ROLE_COLORS[o.role]?.bg, color: ROLE_COLORS[o.role]?.fg }]}>{roleLabel(t, o.role)}</Text>}
            </View>
            {o.description ? <Text style={s.muted}>{o.description}</Text> : null}
            <Text style={s.muted}>{t("dashboard.counts", { members: o.members, scores: o.scores })}</Text>
          </Card>
        </Pressable>
      )) : <Text style={s.muted}>{t("dashboard.empty")}</Text>}
      {isRefetching ? null : <Text onPress={() => { refetch(); home.refetch(); }} style={[s.muted, { textAlign: "center" }]}>{t("common.refresh")}</Text>}

      {err && <Text style={s.error}>{err}</Text>}
      <Card>
        <Text style={s.h2}>{t("dashboard.joinTitle")}</Text>
        <Input placeholder={t("dashboard.inviteCodePlaceholder")} autoCapitalize="characters" maxLength={6} value={code} onChangeText={setCode} />
        <Button title={t("common.join")} disabled={join.isPending || !code} onPress={async () => {
          setErr(null);
          try { const r = await join.mutateAsync(code); router.push({ pathname: "/orchestras/[id]", params: { id: r.id } }); }
          catch (e) { setErr(await errorMessage(e, t)); }
        }} />
      </Card>
      <Card>
        <Text style={s.h2}>{t("dashboard.createTitle")}</Text>
        <Input placeholder={t("dashboard.nameAppPlaceholder")} value={name} onChangeText={setName} />
        <Button title={t("common.create")} disabled={create.isPending || !name.trim()} onPress={async () => {
          setErr(null);
          try { const r = await create.mutateAsync({ name }); setName(""); router.push({ pathname: "/orchestras/[id]", params: { id: r.id } }); }
          catch (e) { setErr(await errorMessage(e, t)); }
        }} />
      </Card>
    </ScrollView>
  );
}
