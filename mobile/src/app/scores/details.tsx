import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import { useTranslate } from "@tolgee/react";
import { errorMessage } from "@/lib/api";
import { INSTRUMENTS } from "@/lib/instruments";
import { useCollections, useCreateCollection, useScore, useToggleCollectionScore, useUpdateScore } from "@/lib/queries";
import { Button, C, Card, Input, s } from "@/lib/ui";
import { instrumentLabel, scoreInstrumentLabel } from "@/i18n/labels";
import RichTextEditor from "@/components/RichTextEditor";

// Detalhes da partitura: coleções em que ela está e, para quem pode, edição das informações.
export default function ScoreDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslate();
  const { data: score } = useScore(id);
  const orchestraId = score?.orchestra_id ?? "";
  const { data: collections } = useCollections(orchestraId);
  const toggle = useToggleCollectionScore(orchestraId);
  const create = useCreateCollection(orchestraId);
  const update = useUpdateScore();
  const [newName, setNewName] = useState("");
  const [shared, setShared] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const [content, setContent] = useState<string | null>(null); // só muda quando o texto foi editado

  useEffect(() => {
    if (score && !form) setForm({
      title: score.title, composer: score.composer ?? "", category: score.category, instrument: score.instrument ?? "",
      tags: score.tags ?? "", hymn_number: score.hymn_number != null ? String(score.hymn_number) : "", source_url: score.source_url ?? "",
    });
  }, [score, form]);

  if (!score || !form) return <Text style={[s.muted, { textAlign: "center", marginTop: 40 }]}>{t("common.loading")}</Text>;
  const inside = new Set(score.collection_ids);
  const editable = (collections ?? []).filter((c) => c.can_edit);
  const canShare = score.can_delete; // arquivista ou acima pode criar coleções da orquestra
  const linkEditable = (score.source_type === "site" || score.source_type === "drive") && !score.source_id;
  const isText = score.source_type === "text";
  const known = INSTRUMENTS.some((i) => i.key === score.instrument);
  const set = (k: string) => (v: string) => setForm((f) => ({ ...(f ?? {}), [k]: v }));

  const Chip = ({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: C.primary, borderColor: C.primary }]}>
      <Text style={{ color: active ? "#fff" : C.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: score.title }} />
      <Card>
        <Text style={s.h2}>{t("collections.title")}</Text>
        {editable.length === 0 && <Text style={s.muted}>{t("collections.none")}</Text>}
        {[true, false].map((sh) => {
          const items = editable.filter((c) => c.shared === sh);
          if (!items.length) return null;
          return (
            <View key={String(sh)} style={{ gap: 6 }}>
              <Text style={[s.muted, { fontSize: 12 }]}>{sh ? t("collections.shared") : t("collections.personal")}</Text>
              {items.map((c) => (
                <Pressable key={c.id} disabled={toggle.isPending} onPress={() => toggle.mutate({ collectionId: c.id, scoreId: id, inside: !inside.has(c.id) })}
                  style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }} accessibilityRole="checkbox" accessibilityState={{ checked: inside.has(c.id) }}>
                  <Text style={{ fontSize: 18, color: inside.has(c.id) ? C.primary : C.muted }}>{inside.has(c.id) ? "☑" : "☐"}</Text>
                  <Text style={{ color: C.text }}>{c.name}</Text>
                </Pressable>
              ))}
            </View>
          );
        })}
        <Input placeholder={t("collections.namePlaceholder")} value={newName} onChangeText={setNewName} maxLength={80} />
        {canShare ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Switch value={shared} onValueChange={setShared} />
            <Text style={s.muted}>{t("collections.createShared")}</Text>
          </View>
        ) : null}
        <Button variant="ghost" title={t("collections.new")} disabled={create.isPending || !newName.trim()} onPress={async () => {
          setErr(null);
          try {
            const r = await create.mutateAsync({ name: newName, shared: shared && canShare });
            await toggle.mutateAsync({ collectionId: r.id, scoreId: id, inside: true });
            setNewName("");
          } catch (e) { setErr(await errorMessage(e, t)); }
        }} />
      </Card>

      {score.can_edit && (
        <Card>
          <Text style={s.h2}>{t("editScore.title")}</Text>
          <Input placeholder={t("addScore.titleAppPlaceholder")} value={form.title} onChangeText={set("title")} />
          <Input placeholder={t("addScore.composer")} value={form.composer} onChangeText={set("composer")} />
          <Input placeholder={t("editScore.hymnNumber")} keyboardType="number-pad" value={form.hymn_number} onChangeText={set("hymn_number")} />
          <Input placeholder={t("addScore.tags")} value={form.tags} onChangeText={set("tags")} />
          {isText && (
            <>
              <Text style={s.h2}>{t("editScore.content")}</Text>
              <RichTextEditor initialHtml={score.content_html ?? ""} onChange={setContent} />
            </>
          )}
          {linkEditable && <Input placeholder={t("editScore.link")} autoCapitalize="none" keyboardType="url" value={form.source_url} onChangeText={set("source_url")} />}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Chip label={t("category.worship")} active={form.category === "worship"} onPress={() => set("category")("worship")} />
            <Chip label={t("category.orchestra")} active={form.category === "orchestra"} onPress={() => set("category")("orchestra")} />
          </View>
          <Text style={s.h2}>{t("addScore.instrument")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Chip label={t("instrument.fullScoreOrAll")} active={!form.instrument} onPress={() => set("instrument")("")} />
            {!known && score.instrument ? <Chip label={scoreInstrumentLabel(t, score) ?? score.instrument} active={form.instrument === score.instrument} onPress={() => set("instrument")(score.instrument ?? "")} /> : null}
            {INSTRUMENTS.map((i) => <Chip key={i.key} label={instrumentLabel(t, i.key) ?? i.key} active={form.instrument === i.key} onPress={() => set("instrument")(i.key)} />)}
          </View>
          <Button title={update.isPending ? t("editScore.saving") : t("editScore.save")} disabled={update.isPending || !form.title.trim()} onPress={async () => {
            setErr(null);
            const { source_url, ...rest } = form;
            if (isText && content === "") return setErr(t("addScore.textError"));
            try {
              await update.mutateAsync({ id, ...rest, ...(linkEditable ? { source_url } : {}), ...(isText && content !== null ? { content } : {}) });
              router.back();
            }
            catch (e) { setErr(await errorMessage(e, t)); }
          }} />
        </Card>
      )}
      {err && <Text style={s.error}>{err}</Text>}
    </ScrollView>
  );
}
