import { router, Stack, useLocalSearchParams } from "expo-router";
import { useDeferredValue, useState } from "react";
import { FlatList, Pressable, Share, Text, View } from "react-native";
import { instrumentLabel } from "@/lib/instruments";
import { useOrchestra, useScores } from "@/lib/queries";
import { Button, C, Input, s } from "@/lib/ui";

const ICON = { pdf: "📄", drive: "🗂️", site: "🔗" } as const;

export default function OrchestraScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { data: o } = useOrchestra(id);
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const { data: scores, isFetching, refetch } = useScores(id, dq);

  return (
    <View style={s.screen}>
      <Stack.Screen options={{ title: o?.name ?? name ?? "Orquestra" }} />
      <FlatList
        data={scores ?? []}
        keyExtractor={(x) => x.id}
        refreshing={isFetching && !dq}
        onRefresh={refetch}
        contentContainerStyle={[s.pad, { paddingBottom: 40 }]}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            {o && (
              <Pressable onPress={() => Share.share({ message: `Entre na orquestra "${o.name}" no app Partituras com o código ${o.invite_code}` })}
                style={[s.card, { borderStyle: "dashed", flexDirection: "row", justifyContent: "space-between" }]}>
                <Text>Convite: <Text style={{ fontWeight: "700", letterSpacing: 3 }}>{o.invite_code}</Text></Text>
                <Text style={{ color: C.primary }}>Compartilhar</Text>
              </Pressable>
            )}
            <Input placeholder="Buscar hino, título, instrumento…" value={q} onChangeText={setQ} autoCorrect={false} />
            <Button title="+ Partitura" onPress={() => router.push({ pathname: "/o/adicionar", params: { id } })} />
          </View>
        }
        ListEmptyComponent={<Text style={[s.muted, { textAlign: "center", marginTop: 24 }]}>{scores ? "Nenhuma partitura encontrada." : "Carregando…"}</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push({ pathname: "/partitura/[id]", params: { id: item.id, title: item.title } })}
            style={[s.card, { flexDirection: "row", alignItems: "center", gap: 10 }]}>
            <Text style={{ fontSize: 22 }}>{ICON[item.source_type] ?? "📄"}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.h2} numberOfLines={1}>{item.title}</Text>
              <Text style={s.muted} numberOfLines={1}>
                {[item.composer, instrumentLabel(item.instrument), item.category === "orquestra" ? "Orquestra" : "Louvor"].filter(Boolean).join(" · ")}
              </Text>
            </View>
            {item.recommended ? <Text style={[s.badge, { backgroundColor: C.okBg, color: C.ok }]}>Seu instrumento</Text> : null}
          </Pressable>
        )}
      />
    </View>
  );
}
