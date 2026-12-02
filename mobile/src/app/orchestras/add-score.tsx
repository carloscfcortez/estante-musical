import * as DocumentPicker from "expo-document-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { errorMessage } from "@/lib/api";
import { readFileAsBlob } from "@/lib/files";
import { INSTRUMENTS } from "@/lib/instruments";
import { useAddScore } from "@/lib/queries";
import { Button, C, Card, Input, s } from "@/lib/ui";
import { useTranslate } from "@tolgee/react";
import { instrumentLabel } from "@/i18n/labels";

export default function AddScore() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslate();
  const add = useAddScore(id);
  const [mode, setMode] = useState<"file" | "url">("file");
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [composer, setComposer] = useState("");
  const [category, setCategory] = useState<"worship" | "orchestra">("worship");
  const [inst, setInst] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const Chip = ({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: C.primary, borderColor: C.primary }]}>
      <Text style={{ color: active ? "#fff" : C.text }}>{label}</Text>
    </Pressable>
  );

  async function save() {
    setErr(null);
    const fd = new FormData();
    fd.append("title", title);
    fd.append("composer", composer);
    fd.append("category", category);
    fd.append("instrument", inst);
    if (mode === "file") {
      if (!file) return setErr(t("addScore.pickPdfError"));
    } else fd.append("url", url);
    try {
      if (mode === "file" && file) {
        // Web gets a real File; native needs the local URI loaded into a Blob (see readFileAsBlob).
        if (Platform.OS === "web" && file.file) fd.append("file", file.file);
        else fd.append("file", await readFileAsBlob(file.uri), file.name);
      }
      await add.mutateAsync(fd);
      router.back();
    } catch (e) { setErr(await errorMessage(e, t)); }
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip label={t("addScore.uploadPdf")} active={mode === "file"} onPress={() => setMode("file")} />
        <Chip label={t("addScore.linkShort")} active={mode === "url"} onPress={() => setMode("url")} />
      </View>
      <Card>
        {mode === "file" ? (
          <Button variant="ghost" title={file ? `📄 ${file.name}` : t("addScore.pickPdf")} onPress={async () => {
            const r = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
            if (!r.canceled) { setFile(r.assets[0]); if (!title) setTitle(r.assets[0].name.replace(/\.pdf$/i, "")); }
          }} />
        ) : (
          <Input placeholder="https://drive.google.com/file/d/…" autoCapitalize="none" keyboardType="url" value={url} onChangeText={setUrl} />
        )}
        <Input placeholder={t("addScore.titleAppPlaceholder")} value={title} onChangeText={setTitle} />
        <Input placeholder={t("addScore.composer")} value={composer} onChangeText={setComposer} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Chip label={t("category.worship")} active={category === "worship"} onPress={() => setCategory("worship")} />
          <Chip label={t("category.orchestra")} active={category === "orchestra"} onPress={() => setCategory("orchestra")} />
        </View>
        <Text style={s.h2}>{t("addScore.instrument")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Chip label={t("instrument.fullScoreOrAll")} active={!inst} onPress={() => setInst("")} />
          {INSTRUMENTS.map((i) => <Chip key={i.key} label={instrumentLabel(t, i.key) ?? i.key} active={inst === i.key} onPress={() => setInst(i.key)} />)}
        </View>
        {err && <Text style={s.error}>{err}</Text>}
        <Button title={add.isPending ? t("common.sending") : t("addScore.submit")} disabled={add.isPending || !title.trim()} onPress={save} />
      </Card>
    </ScrollView>
  );
}
