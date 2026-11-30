import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useTranslate } from "@tolgee/react";
import { instrumentLabel } from "@/i18n/labels";
import { useHome } from "@/lib/queries";
import type { HomeScore } from "@/lib/types";
import { C, Card, s } from "@/lib/ui";

// Topo da tela inicial: abertas recentemente, favoritas e coleções do usuário.
export default function HomeSections({ manyOrchestras }: { manyOrchestras: boolean }) {
  const { t } = useTranslate();
  const { data } = useHome();
  const [allFav, setAllFav] = useState(false);
  if (!data) return null;
  const { recent, favorites, collections } = data;
  if (!recent.length && !favorites.length && !collections.length)
    return <Text style={[s.muted, { padding: 12, borderWidth: 1, borderStyle: "dashed", borderColor: C.border, borderRadius: 12 }]}>{t("dashboard.homeEmpty")}</Text>;

  const title = (x: HomeScore) => `${x.hymn_number ? `${x.hymn_number}. ` : ""}${x.title}`;
  const sub = (x: HomeScore) => [instrumentLabel(t, x.instrument) ?? t("instrument.fullScoreShort"), manyOrchestras ? x.orchestra_name : null].filter(Boolean).join(" · ");
  const open = (x: HomeScore) => router.push({ pathname: "/scores/[id]", params: { id: x.id, title: title(x) } });
  const favShown = allFav ? favorites : favorites.slice(0, 5);

  return (
    <View style={{ gap: 16 }}>
      {recent.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={s.h2}>{t("dashboard.recent")}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {recent.map((x) => (
              <Pressable key={x.id} onPress={() => open(x)} style={[s.card, { width: 160, gap: 4 }]}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: C.primary }}>{x.source_type.toUpperCase()}</Text>
                <Text style={{ color: C.text, fontWeight: "600" }} numberOfLines={2}>{title(x)}</Text>
                <Text style={[s.muted, { fontSize: 12 }]} numberOfLines={1}>{sub(x)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {favorites.length > 0 && (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
            <Text style={s.h2}>★ {t("dashboard.favorites")}</Text>
            {favorites.length > 5 ? (
              <Text onPress={() => setAllFav((v) => !v)} style={{ color: C.primary }}>
                {allFav ? t("dashboard.showLess") : `${t("dashboard.seeAll")} (${favorites.length})`}
              </Text>
            ) : null}
          </View>
          <Card>
            {favShown.map((x) => (
              <Pressable key={x.id} onPress={() => open(x)} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }}>
                <Text style={{ color: "#f59e0b", fontSize: 16 }}>★</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontWeight: "600" }} numberOfLines={1}>{title(x)}</Text>
                  <Text style={[s.muted, { fontSize: 12 }]} numberOfLines={1}>{sub(x)}</Text>
                </View>
              </Pressable>
            ))}
          </Card>
        </View>
      )}

      {collections.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={s.h2}>{t("dashboard.collections")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {collections.map((c) => (
              <Pressable key={c.id} style={[s.card, { width: "47%", gap: 2 }]}
                onPress={() => router.push({ pathname: "/orchestras/[id]", params: { id: c.orchestra_id, name: c.orchestra_name, collection: c.id } })}>
                <Text style={{ color: C.text, fontWeight: "600" }} numberOfLines={1}>{c.name}</Text>
                <Text style={[s.muted, { fontSize: 12 }]} numberOfLines={1}>{t("collections.count", { count: c.score_count })} · {c.shared ? t("collections.shared") : t("collections.personal")}</Text>
                {manyOrchestras ? <Text style={[s.muted, { fontSize: 11 }]} numberOfLines={1}>{c.orchestra_name}</Text> : null}
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
