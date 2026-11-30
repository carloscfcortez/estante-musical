import { Stack, useLocalSearchParams } from "expo-router";
import { useDeferredValue, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, Switch, Text, View } from "react-native";
import { useTranslate } from "@tolgee/react";
import { instrumentLabel, type TFn } from "@/i18n/labels";
import { errorMessage } from "@/lib/api";
import { useAddScoresToCollection, useCollectionScoreIds, useRemoveScoresFromCollection, useScores, useToggleCollectionScore } from "@/lib/queries";
import type { Part } from "@/lib/types";
import { Button, C, Input, s } from "@/lib/ui";

const partLabel = (t: TFn, p: Part) => [instrumentLabel(t, p.instrument_key ?? p.instrument) ?? t("instrument.fullScoreShort"), p.part].filter(Boolean).join(" ");

// Escolher várias partituras para a coleção. As que já estão nela vêm marcadas; tocar nelas tira da coleção.
export default function CollectionScores() {
  const { id, collectionId, name } = useLocalSearchParams<{ id: string; collectionId: string; name?: string }>();
  const { t } = useTranslate();
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [onlyInside, setOnlyInside] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<string | null>(null);
  const { data: inside } = useCollectionScoreIds(collectionId);
  const insideSet = useMemo(() => new Set(inside?.score_ids ?? []), [inside]);
  const { data, isFetchingNextPage, hasNextPage, fetchNextPage } = useScores(id, dq, "", false, onlyInside ? collectionId : "");
  const works = data?.pages.flatMap((p) => p.works) ?? [];
  const add = useAddScoresToCollection(id);
  const toggle = useToggleCollectionScore(id);
  const remove = useRemoveScoresFromCollection(id);
  const removeAll = (ids: string[], title: string) =>
    Alert.alert(t("collections.removeAllParts"), t("collections.confirmRemoveWork", { title, count: ids.length }), [
      { text: t("editScore.cancel"), style: "cancel" },
      { text: t("collections.removeAllParts"), style: "destructive", onPress: async () => {
        setMsg(null);
        try {
          const r = await remove.mutateAsync({ collectionId, scoreIds: ids });
          flip(ids, false);
          setMsg(t("collections.removed", { count: r.removed }));
        } catch (e) { setMsg(await errorMessage(e, t)); }
      } },
    ]);
  const flip = (ids: string[], on: boolean) => setSelected((prev) => {
    const next = new Set(prev);
    ids.forEach((i) => (on ? next.add(i) : next.delete(i)));
    return next;
  });

  return (
    <View style={s.screen}>
      <Stack.Screen options={{ title: t("collections.pickerTitle", { name: name ?? "" }) }} />
      <FlatList
        data={works}
        keyExtractor={(w) => w.work_key}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => { if (hasNextPage && !isFetchingNextPage) fetchNextPage(); }}
        onEndReachedThreshold={0.5}
        contentContainerStyle={[s.pad, { paddingBottom: 120 }]}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            <Input placeholder={t("collections.pickerSearch")} value={q} onChangeText={setQ} autoCorrect={false} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Switch value={onlyInside} onValueChange={setOnlyInside} />
              <Text style={s.muted}>{t("collections.onlyInCollection")}</Text>
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={[s.muted, { textAlign: "center", marginTop: 24 }]}>{!data ? t("common.loading") : t("collections.noResults")}</Text>}
        ListFooterComponent={isFetchingNextPage ? <ActivityIndicator style={{ marginVertical: 16 }} /> : undefined}
        renderItem={({ item: w }) => {
          const free = w.parts.filter((p) => !insideSet.has(p.id)).map((p) => p.id);
          const ins = w.parts.filter((p) => insideSet.has(p.id)).map((p) => p.id);
          return (
            <View style={s.card}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={[s.h2, { flex: 1 }]} numberOfLines={1}>{w.hymn_number ? `${w.hymn_number}. ` : ""}{w.title}</Text>
                {free.length > 1 ? <Text onPress={() => flip(free, true)} style={{ color: C.primary, fontSize: 12 }}>{t("collections.addAllParts")}</Text> : null}
                {ins.length > 0 ? <Text onPress={() => removeAll(ins, w.title)} style={{ color: "#dc2626", fontSize: 12 }}>{t("collections.removeAllParts")}{ins.length > 1 ? ` (${ins.length})` : ""}</Text> : null}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {w.parts.map((p) => {
                  const isIn = insideSet.has(p.id);
                  const on = isIn || selected.has(p.id);
                  return (
                    <Pressable key={p.id} disabled={toggle.isPending} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                      onPress={() => isIn ? toggle.mutate({ collectionId, scoreId: p.id, inside: false }) : flip([p.id], !on)}
                      style={[s.chip, { paddingVertical: 5, paddingHorizontal: 10 }, on && { backgroundColor: isIn ? C.okBg : "#e0e7ff", borderColor: isIn ? C.ok : C.primary }]}>
                      <Text style={{ fontSize: 13, color: on ? (isIn ? C.ok : C.primary) : C.text }}>{on ? "✓ " : ""}{partLabel(t, p)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        }}
      />
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 28, gap: 6, backgroundColor: C.bg, borderTopWidth: 1, borderColor: C.border }}>
        {msg ? <Text style={[s.muted, { textAlign: "center" }]}>{msg}</Text> : null}
        <Button title={t("collections.addSelected", { count: selected.size })} disabled={!selected.size || add.isPending} onPress={async () => {
          setMsg(null);
          try {
            const r = await add.mutateAsync({ collectionId, scoreIds: [...selected] });
            setSelected(new Set());
            setMsg(t("collections.added", { count: r.added }));
          } catch (e) { setMsg(await errorMessage(e, t)); }
        }} />
      </View>
    </View>
  );
}
