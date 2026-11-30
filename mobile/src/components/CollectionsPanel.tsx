import { router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, Switch, Text, View } from "react-native";
import { useTranslate } from "@tolgee/react";
import { errorMessage } from "@/lib/api";
import { useCollections, useCreateCollection, useDeleteCollection, useOrchestra, useRenameCollection } from "@/lib/queries";
import { Button, C, Card, Input, s } from "@/lib/ui";

// Criar, renomear e excluir coleções (da orquestra e pessoais) e abrir o seletor de partituras.
// Criar e renomear abrem num modal. onView: mostra as partituras da coleção na aba Partituras.
export default function CollectionsPanel({ id, onView }: { id: string; onView?: (collectionId: string) => void }) {
  const { t } = useTranslate();
  const { data: o } = useOrchestra(id);
  const { data: list } = useCollections(id);
  const create = useCreateCollection(id);
  const rename = useRenameCollection(id);
  const del = useDeleteCollection(id);
  // form: null = fechado; id null = nova coleção
  const [form, setForm] = useState<{ id: string | null; name: string; shared: boolean } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const canShare = !!o?.permissions.manageScores;
  const openPicker = (collectionId: string, name: string) =>
    router.push({ pathname: "/orchestras/collection-scores", params: { id, collectionId, name } });
  const openForm = (c?: { id: string; name: string }) => { setErr(null); setForm(c ? { id: c.id, name: c.name, shared: false } : { id: null, name: "", shared: false }); };

  const save = async () => {
    if (!form) return;
    setErr(null);
    try {
      if (form.id) {
        await rename.mutateAsync({ id: form.id, name: form.name });
        setForm(null);
      } else {
        const r = await create.mutateAsync({ name: form.name, shared: canShare && form.shared });
        const name = form.name.trim();
        setForm(null);
        openPicker(r.id, name); // coleção nova: já abre o seletor de partituras
      }
    } catch (e) { setErr(await errorMessage(e, t)); }
  };

  return (
    <View style={{ gap: 12 }}>
      <Button title={`+ ${t("collections.new")}`} onPress={() => openForm()} />
      <Card>
        {list?.length === 0 && <Text style={s.muted}>{t("collections.none")}</Text>}
        {list?.map((c) => (
          <View key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
            <Pressable style={{ flex: 1 }} onPress={() => (c.can_edit ? openPicker(c.id, c.name) : onView?.(c.id))}>
              <Text style={{ color: C.text, fontWeight: "600" }}>{c.name}</Text>
              <Text style={[s.muted, { fontSize: 12 }]}>{c.shared ? t("collections.sharedHint") : t("collections.personalHint")} · {t("collections.count", { count: c.score_count })}</Text>
              <View style={{ flexDirection: "row", gap: 14, marginTop: 4 }}>
                {onView ? <Text onPress={() => onView(c.id)} style={{ color: C.muted, fontSize: 13 }}>{t("collections.viewScores")}</Text> : null}
                {c.can_edit ? <Text onPress={() => openPicker(c.id, c.name)} style={{ color: C.primary, fontSize: 13, fontWeight: "600" }}>{t("collections.addScores")}</Text> : null}
              </View>
            </Pressable>
            {c.can_edit ? (
              <>
                <Pressable hitSlop={8} onPress={() => openForm(c)}><Text style={{ color: C.primary }}>{t("collections.rename")}</Text></Pressable>
                <Pressable hitSlop={8} onPress={() => Alert.alert(t("collections.delete"), t("collections.confirmDelete", { name: c.name }), [
                  { text: t("editScore.cancel"), style: "cancel" },
                  { text: t("common.delete"), style: "destructive", onPress: () => del.mutate(c.id) },
                ])}><Text style={{ color: "#dc2626" }}>{t("common.delete")}</Text></Pressable>
              </>
            ) : null}
          </View>
        ))}
      </Card>

      <Modal visible={!!form} transparent animationType="fade" onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "rgba(15,23,42,0.4)" }}>
          <Pressable style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} onPress={() => setForm(null)} />
          {form ? (
            <Card>
              <Text style={s.h2}>{form.id ? t("collections.editTitle") : t("collections.new")}</Text>
              <Input autoFocus placeholder={t("collections.namePlaceholder")} value={form.name} maxLength={80}
                onChangeText={(v) => setForm({ ...form, name: v })} onSubmitEditing={save} returnKeyType="done" />
              {canShare && !form.id ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Switch value={form.shared} onValueChange={(v) => setForm({ ...form, shared: v })} />
                  <Text style={s.muted}>{t("collections.createShared")}</Text>
                </View>
              ) : null}
              {err ? <Text style={s.error}>{err}</Text> : null}
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}><Button title={t("editScore.cancel")} variant="ghost" onPress={() => setForm(null)} /></View>
                <View style={{ flex: 1 }}><Button title={form.id ? t("collections.save") : t("collections.create")}
                  disabled={create.isPending || rename.isPending || !form.name.trim()} onPress={save} /></View>
              </View>
            </Card>
          ) : null}
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
