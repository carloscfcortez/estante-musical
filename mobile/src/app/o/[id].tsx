import { router, Stack, useLocalSearchParams } from "expo-router";
import { useDeferredValue, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Share, Text, View } from "react-native";
import { instrumentLabel } from "@/lib/instruments";
import { useOrchestra, useScores } from "@/lib/queries";
import type { Part, WorkItem } from "@/lib/types";
import { Button, C, Input, s } from "@/lib/ui";

const ICON = { pdf: "📄", drive: "🗂️", site: "🔗" } as const;
const partLabel = (p: Part) => [instrumentLabel(p.instrument_key ?? p.instrument) ?? "Grade", p.part].filter(Boolean).join(" ");
const openPart = (p: Part, title: string) => router.push({ pathname: "/partitura/[id]", params: { id: p.id, title } });

export default function OrchestraScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { data: o } = useOrchestra(id);
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  // Paginado: 20 obras por vez; a próxima página vem quando a rolagem chega perto do fim.
  const { data, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = useScores(id, dq);
  const works = data?.pages.flatMap((p) => p.works) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  return (
    <View style={s.screen}>
      <Stack.Screen options={{
        title: o?.name ?? name ?? "Orquestra",
        headerRight: () => (
          <Pressable hitSlop={10} onPress={() => router.push({ pathname: "/o/configuracoes", params: { id } })}>
            <Text style={{ color: C.primary, fontSize: 15 }}>Ajustes</Text>
          </Pressable>
        ),
      }} />
      <FlatList
        data={works}
        keyExtractor={(w) => w.work_key}
        refreshing={isFetching && !isFetchingNextPage && !dq}
        onRefresh={refetch}
        onEndReached={() => { if (hasNextPage && !isFetchingNextPage) fetchNextPage(); }}
        onEndReachedThreshold={0.5}
        initialNumToRender={12}
        windowSize={7}
        removeClippedSubviews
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
            {data ? <Text style={s.muted}>{total} {total === 1 ? "obra" : "obras"} · mostrando {works.length}</Text> : null}
          </View>
        }
        ListEmptyComponent={<Text style={[s.muted, { textAlign: "center", marginTop: 24 }]}>{data ? "Nenhuma partitura encontrada." : "Carregando…"}</Text>}
        ListFooterComponent={isFetchingNextPage ? <ActivityIndicator style={{ marginVertical: 16 }} /> : undefined}
        renderItem={({ item }) => <WorkRow w={item} />}
      />
    </View>
  );
}

function WorkRow({ w }: { w: WorkItem }) {
  const [open, setOpen] = useState(false);
  const main = w.recommended ?? w.parts[0];
  const rest = w.parts.filter((p) => p.id !== main.id);
  const others = open ? rest : rest.slice(0, 8);
  const title = `${w.hymn_number ? `${w.hymn_number}. ` : ""}${w.title}`;
  return (
    <View style={s.card}>
      <Pressable onPress={() => openPart(main, title)} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Text style={{ fontSize: 22 }}>{ICON[main.source_type] ?? "📄"}</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.h2} numberOfLines={1}>{title}</Text>
          <Text style={s.muted} numberOfLines={1}>
            {[w.composer, partLabel(main), w.category === "orquestra" ? "Orquestra" : "Louvor"].filter(Boolean).join(" · ")}
          </Text>
        </View>
        {w.recommended ? <Text style={[s.badge, { backgroundColor: C.okBg, color: C.ok }]}>Seu instrumento</Text> : null}
      </Pressable>
      {others.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {others.map((p) => (
            <Pressable key={p.id} onPress={() => openPart(p, title)} style={[s.chip, { paddingVertical: 4, paddingHorizontal: 10 }]}>
              <Text style={{ fontSize: 12, color: C.text }}>{partLabel(p)}</Text>
            </Pressable>
          ))}
          {rest.length > others.length ? <Text onPress={() => setOpen(true)} style={{ alignSelf: "center", color: C.primary }}>+{rest.length - others.length}</Text> : null}
        </View>
      )}
    </View>
  );
}
