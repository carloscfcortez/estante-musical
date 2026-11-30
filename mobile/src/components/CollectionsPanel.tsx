import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Switch, Text, TextInput, View } from "react-native";
import { useTranslate } from "@tolgee/react";
import { errorMessage } from "@/lib/api";
import { useCollections, useCreateCollection, useDeleteCollection, useOrchestra, useRenameCollection } from "@/lib/queries";
import { Button, C, Card, Input, s } from "@/lib/ui";

// Criar, renomear e excluir coleções (da orquestra e pessoais) e abrir o seletor de partituras.
// onView: mostra as partituras da coleção na aba Partituras.
export default function CollectionsPanel({ id, onView }: { id: string; onView?: (collectionId: string) => void }) {
  const { t } = useTranslate();
  const { data: o } = useOrchestra(id);
  const { data: list } = useCollections(id);
  const create = useCreateCollection(id);
  const rename = useRenameCollection(id);
  const del = useDeleteCollection(id);
  const [name, setName] = useState("");
  const [shared, setShared] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const canShare = !!o?.permissions.manageScores;
  const openPicker = (collectionId: string, name: string) =>
    router.push({ pathname: "/orchestras/collection-scores", params: { id, collectionId, name } });

  return (
    <View style={{ gap: 12 }}>
      <Card>
        {list?.length === 0 && <Text style={s.muted}>{t("collections.none")}</Text>}
        {list?.map((c) => (
          <View key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
            <View style={{ flex: 1 }}>
              {editing?.id === c.id ? (
                <TextInput autoFocus value={editing.name} onChangeText={(v) => setEditing({ id: c.id, name: v })} style={s.input} maxLength={80}
                  onSubmitEditing={() => { if (editing.name.trim()) rename.mutate({ id: c.id, name: editing.name }); setEditing(null); }} />
              ) : (
                <Pressable onPress={() => (c.can_edit ? openPicker(c.id, c.name) : onView?.(c.id))}>
                  <Text style={{ color: C.text, fontWeight: "600" }}>{c.name}</Text>
                  <Text style={[s.muted, { fontSize: 12 }]}>{c.shared ? t("collections.sharedHint") : t("collections.personalHint")} · {t("collections.count", { count: c.score_count })}</Text>
                  <View style={{ flexDirection: "row", gap: 14, marginTop: 4 }}>
                    {onView ? <Text onPress={() => onView(c.id)} style={{ color: C.muted, fontSize: 13 }}>{t("collections.viewScores")}</Text> : null}
                    {c.can_edit ? <Text onPress={() => openPicker(c.id, c.name)} style={{ color: C.primary, fontSize: 13, fontWeight: "600" }}>{t("collections.addScores")}</Text> : null}
                  </View>
                </Pressable>
              )}
            </View>
            {c.can_edit && editing?.id !== c.id ? (
              <>
                <Pressable hitSlop={8} onPress={() => setEditing({ id: c.id, name: c.name })}><Text style={{ color: C.primary }}>{t("collections.rename")}</Text></Pressable>
                <Pressable hitSlop={8} onPress={() => Alert.alert(t("collections.delete"), t("collections.confirmDelete", { name: c.name }), [
                  { text: t("editScore.cancel"), style: "cancel" },
                  { text: t("common.delete"), style: "destructive", onPress: () => del.mutate(c.id) },
                ])}><Text style={{ color: "#dc2626" }}>{t("common.delete")}</Text></Pressable>
              </>
            ) : null}
          </View>
        ))}
      </Card>
      <Card>
        <Text style={s.h2}>{t("collections.new")}</Text>
        <Input placeholder={t("collections.namePlaceholder")} value={name} onChangeText={setName} maxLength={80} />
        {canShare ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Switch value={shared} onValueChange={setShared} />
            <Text style={s.muted}>{t("collections.createShared")}</Text>
          </View>
        ) : null}
        {err && <Text style={s.error}>{err}</Text>}
        <Button title={t("collections.create")} disabled={create.isPending || !name.trim()} onPress={async () => {
          setErr(null);
          try { await create.mutateAsync({ name, shared: canShare && shared }); setName(""); }
          catch (e) { setErr(await errorMessage(e, t)); }
        }} />
      </Card>
    </View>
  );
}
