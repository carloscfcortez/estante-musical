import { router, Stack, useLocalSearchParams } from "expo-router";
import { useDeferredValue, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Share, Text, View } from "react-native";
import { INSTRUMENTS } from "@/lib/instruments";
import { useTranslate } from "@tolgee/react";
import { categoryLabel, instrumentLabel, type TFn } from "@/i18n/labels";
import { useCollections, useOrchestra, useScores, useToggleFavorite } from "@/lib/queries";
import type { Part, WorkItem } from "@/lib/types";
import { Button, C, FavoriteStar, Input, s } from "@/lib/ui";
import { inviteUrl } from "@/lib/pendingInvite";
import CollectionsPanel from "@/components/CollectionsPanel";

const SOURCE_BADGE = { pdf: "PDF", image: "IMG", text: "TXT", drive: "DRIVE", site: "SITE" } as const;
const partLabel = (t: TFn, p: Part) => [instrumentLabel(t, p.instrument_key ?? p.instrument) ?? t("instrument.fullScoreShort"), p.part].filter(Boolean).join(" ");
const openPart = (p: Part, title: string) => router.push({ pathname: "/scores/[id]", params: { id: p.id, title } });

export default function OrchestraScreen() {
  const { id, name, collection: initialCollection } = useLocalSearchParams<{ id: string; name?: string; collection?: string }>();
  const { t } = useTranslate();
  const { data: o } = useOrchestra(id);
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  // filtro de instrumento (fica guardado enquanto a tela está aberta, inclusive ao voltar da partitura)
  const [instrument, setInstrument] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [collection, setCollection] = useState(initialCollection ?? "");
  const [tab, setTab] = useState<"scores" | "collections">("scores");
  const { data: collections } = useCollections(id);
  // Paginado: 20 obras por vez; a próxima página vem quando a rolagem chega perto do fim.
  const { data, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = useScores(id, dq, instrument, favorites, collection);
  const works = data?.pages.flatMap((p) => p.works) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  return (
    <View style={s.screen}>
      <Stack.Screen options={{ title: o?.name ?? name ?? t("orchestra.title") }} />
      <FlatList
        data={tab === "scores" ? works : []}
        keyExtractor={(w) => w.work_key}
        keyboardShouldPersistTaps="handled"
        refreshing={tab === "scores" && isFetching && !isFetchingNextPage && !dq}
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
              <Pressable onPress={() => Share.share({ message: t("orchestra.shareMessage", { name: o.name, code: o.invite_code, link: inviteUrl(o.invite_code) }) })}
                style={[s.card, { borderStyle: "dashed", flexDirection: "row", justifyContent: "space-between" }]}>
                <Text>{t("orchestra.inviteShort")} <Text style={{ fontWeight: "700", letterSpacing: 3 }}>{o.invite_code}</Text></Text>
                <Text style={{ color: C.primary }}>{t("common.share")}</Text>
              </Pressable>
            )}
            <View style={{ flexDirection: "row", borderRadius: 10, borderWidth: 1, borderColor: C.border, overflow: "hidden" }}>
              {(["scores", "collections"] as const).map((k) => (
                <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}
                  style={{ flex: 1, paddingVertical: 9, alignItems: "center", backgroundColor: tab === k ? C.primary : "#fff" }}>
                  <Text style={{ color: tab === k ? "#fff" : C.text, fontWeight: "600" }}>{t(`orchestra.tabs.${k}`)}</Text>
                </Pressable>
              ))}
            </View>
            {tab === "collections" ? <CollectionsPanel id={id} onView={(c) => { setCollection(c); setTab("scores"); }} /> : <>
            <Input placeholder={t("orchestra.searchAppPlaceholder")} value={q} onChangeText={setQ} autoCorrect={false} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              <Pressable onPress={() => setFavorites((v) => !v)} accessibilityState={{ selected: favorites }}
                style={[s.chip, { paddingVertical: 6 }, favorites && { backgroundColor: "#fef3c7", borderColor: "#f59e0b" }]}>
                <Text style={{ color: favorites ? "#b45309" : C.text, fontSize: 13 }}>{favorites ? "★" : "☆"} {t("favorites.filter")}</Text>
              </Pressable>
              {[{ key: "", label: t("instrument.allShort") }, ...INSTRUMENTS.map((i) => ({ key: i.key, label: instrumentLabel(t, i.key) ?? i.key }))].map((i) => {
                const active = instrument === i.key;
                return (
                  <Pressable key={i.key || "todos"} onPress={() => setInstrument(i.key)}
                    style={[s.chip, { paddingVertical: 6 }, active && { backgroundColor: C.primary, borderColor: C.primary }]}>
                    <Text style={{ color: active ? "#fff" : C.text, fontSize: 13 }}>{i.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {[{ id: "", name: t("collections.all"), shared: true }, ...(collections ?? [])].map((c) => {
                const active = collection === c.id;
                return (
                  <Pressable key={c.id || "all"} onPress={() => setCollection(c.id)}
                    style={[s.chip, { paddingVertical: 6 }, active && { backgroundColor: C.primary, borderColor: C.primary }]}>
                    <Text style={{ color: active ? "#fff" : C.text, fontSize: 13 }}>{c.id && !c.shared ? "• " : ""}{c.name}</Text>
                  </Pressable>
                );
              })}
              <Pressable onPress={() => setTab("collections")} style={[s.chip, { paddingVertical: 6, borderStyle: "dashed" }]}>
                <Text style={{ color: C.primary, fontSize: 13 }}>{t("collections.manage")}</Text>
              </Pressable>
            </ScrollView>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {o?.permissions.manageScores ? <View style={{ flex: 1 }}><Button title={t("orchestra.addScore")} onPress={() => router.push({ pathname: "/orchestras/add-score", params: { id } })} /></View> : null}
              <View style={{ flex: 1 }}><Button title={t("orchestra.settings")} variant="ghost" onPress={() => router.push({ pathname: "/orchestras/settings", params: { id } })} /></View>
            </View>
            {data ? <Text style={s.muted}>{t("works.summary", { total, fuzzy: "false", shown: works.length })}</Text> : null}
            </>}
          </View>
        }
        ListEmptyComponent={tab === "collections" ? undefined : <Text style={[s.muted, { textAlign: "center", marginTop: 24 }]}>{!data ? t("common.loading") : collection && !dq && !instrument ? t("collections.empty") : favorites && !dq && !instrument ? t("favorites.empty") : t("works.empty")}</Text>}
        ListFooterComponent={isFetchingNextPage ? <ActivityIndicator style={{ marginVertical: 16 }} /> : undefined}
        renderItem={({ item }) => <WorkRow w={item} />}
      />
    </View>
  );
}

function WorkRow({ w }: { w: WorkItem }) {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);
  const main = w.recommended ?? w.parts[0];
  const rest = w.parts.filter((p) => p.id !== main.id);
  const others = open ? rest : rest.slice(0, 8);
  const title = `${w.hymn_number ? `${w.hymn_number}. ` : ""}${w.title}`;
  const toggle = useToggleFavorite();
  const fav = toggle.isPending ? !main.favorite : !!main.favorite;
  return (
    <View style={s.card}>
      <Pressable onPress={() => openPart(main, title)} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ width: 44, paddingVertical: 4, borderRadius: 6, backgroundColor: "#eef2ff", alignItems: "center" }}>
          <Text style={{ fontSize: 10, fontWeight: "700", color: C.primary }}>{SOURCE_BADGE[main.source_type] ?? "PDF"}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.h2} numberOfLines={1}>{title}</Text>
          <Text style={s.muted} numberOfLines={1}>
            {[w.composer, partLabel(t, main), categoryLabel(t, w.category ?? "worship")].filter(Boolean).join(" · ")}
          </Text>
        </View>
        {w.recommended ? <Text style={[s.badge, { backgroundColor: C.okBg, color: C.ok }]}>{t("works.yourInstrument")}</Text> : null}
        <FavoriteStar on={fav} disabled={toggle.isPending} label={fav ? t("favorites.remove") : t("favorites.add")}
          onPress={() => toggle.mutate({ id: main.id, favorite: !main.favorite })} />
      </Pressable>
      {others.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {others.map((p) => (
            <Pressable key={p.id} onPress={() => openPart(p, title)} style={[s.chip, { paddingVertical: 4, paddingHorizontal: 10 }]}>
              <Text style={{ fontSize: 12, color: C.text }}>{p.favorite ? "★ " : ""}{partLabel(t, p)}</Text>
            </Pressable>
          ))}
          {rest.length > others.length ? <Text onPress={() => setOpen(true)} style={{ alignSelf: "center", color: C.primary }}>+{rest.length - others.length}</Text> : null}
        </View>
      )}
    </View>
  );
}
