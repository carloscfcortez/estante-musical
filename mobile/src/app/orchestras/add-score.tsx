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
import RichTextEditor from "@/components/RichTextEditor";

// PDF ou imagens (uma por página, na ordem escolhida; HEIC vira JPEG no servidor).
const FILE_TYPES = ["application/pdf", "image/*"];

const isImage = (f: DocumentPicker.DocumentPickerAsset) => (f.mimeType ?? "").startsWith("image/") || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name);

export default function AddScore() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslate();
  const add = useAddScore(id);
  const [mode, setMode] = useState<"file" | "text" | "url">("file");
  const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>([]);
  const [content, setContent] = useState("");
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
      if (!files.length) return setErr(t("addScore.pickFileError"));
    } else if (mode === "text") {
      if (!content) return setErr(t("addScore.textError"));
      fd.append("content", content);
    } else fd.append("url", url);
    try {
      if (mode === "file") {
        // Web gets a real File; native needs the local URI loaded into a Blob (see readFileAsBlob).
        for (const file of files) {
          if (Platform.OS === "web" && file.file) fd.append("file", file.file);
          else fd.append("file", await readFileAsBlob(file.uri), file.name);
        }
      }
      await add.mutateAsync(fd);
      router.back();
    } catch (e) { setErr(await errorMessage(e, t)); }
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip label={t("addScore.uploadFileShort")} active={mode === "file"} onPress={() => setMode("file")} />
        <Chip label={t("addScore.text")} active={mode === "text"} onPress={() => setMode("text")} />
        <Chip label={t("addScore.linkShort")} active={mode === "url"} onPress={() => setMode("url")} />
      </View>
      <Card>
        {mode === "file" ? (
          <>
            <Button variant="ghost" title={
              files.length === 1 ? `${isImage(files[0]) ? "🖼️" : "📄"} ${files[0].name}`
                : files.length > 1 ? `🖼️ ${t("addScore.filesSelected", { count: files.length })}` : t("addScore.pickFile")
            } onPress={async () => {
              const r = await DocumentPicker.getDocumentAsync({ type: FILE_TYPES, multiple: true, copyToCacheDirectory: true });
              if (!r.canceled && r.assets.length) {
                setFiles(r.assets);
                if (!title) setTitle(r.assets[0].name.replace(/\.(pdf|jpe?g|png|webp|gif|heic|heif)$/i, ""));
              }
            }} />
            <Text style={s.muted}>{t("addScore.fileHint")}</Text>
          </>
        ) : mode === "text" ? (
          <>
            <RichTextEditor onChange={setContent} />
            <Text style={s.muted}>{t("addScore.textHint")}</Text>
          </>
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
