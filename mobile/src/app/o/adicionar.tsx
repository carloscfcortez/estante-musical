import * as DocumentPicker from "expo-document-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { errorMessage } from "@/lib/api";
import { INSTRUMENTS } from "@/lib/instruments";
import { useAddScore } from "@/lib/queries";
import { Button, C, Card, Input, s } from "@/lib/ui";

export default function AddScore() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const add = useAddScore(id);
  const [mode, setMode] = useState<"arquivo" | "url">("arquivo");
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [composer, setComposer] = useState("");
  const [category, setCategory] = useState<"louvor" | "orquestra">("louvor");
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
    fd.append("titulo", title);
    fd.append("compositor", composer);
    fd.append("categoria", category);
    fd.append("instrumento", inst);
    if (mode === "arquivo") {
      if (!file) return setErr("Escolha um PDF.");
      if (Platform.OS === "web" && file.file) fd.append("arquivo", file.file);
      // React Native aceita { uri, name, type } no FormData
      else fd.append("arquivo", { uri: file.uri, name: file.name, type: "application/pdf" } as unknown as Blob);
    } else fd.append("url", url);
    try { await add.mutateAsync(fd); router.back(); } catch (e) { setErr(await errorMessage(e)); }
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip label="Enviar PDF" active={mode === "arquivo"} onPress={() => setMode("arquivo")} />
        <Chip label="Link (site / Drive)" active={mode === "url"} onPress={() => setMode("url")} />
      </View>
      <Card>
        {mode === "arquivo" ? (
          <Button variant="ghost" title={file ? `📄 ${file.name}` : "Escolher PDF"} onPress={async () => {
            const r = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
            if (!r.canceled) { setFile(r.assets[0]); if (!title) setTitle(r.assets[0].name.replace(/\.pdf$/i, "")); }
          }} />
        ) : (
          <Input placeholder="https://drive.google.com/file/d/…" autoCapitalize="none" keyboardType="url" value={url} onChangeText={setUrl} />
        )}
        <Input placeholder="Título (ex.: Hino 50 – Grandioso és Tu)" value={title} onChangeText={setTitle} />
        <Input placeholder="Compositor / autor" value={composer} onChangeText={setComposer} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Chip label="Louvor" active={category === "louvor"} onPress={() => setCategory("louvor")} />
          <Chip label="Orquestra" active={category === "orquestra"} onPress={() => setCategory("orquestra")} />
        </View>
        <Text style={s.h2}>Instrumento da partitura</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Chip label="Grade / todos" active={!inst} onPress={() => setInst("")} />
          {INSTRUMENTS.map((i) => <Chip key={i.key} label={i.label} active={inst === i.key} onPress={() => setInst(i.key)} />)}
        </View>
        {err && <Text style={s.error}>{err}</Text>}
        <Button title={add.isPending ? "Enviando…" : "Salvar partitura"} disabled={add.isPending || !title.trim()} onPress={save} />
      </Card>
    </ScrollView>
  );
}
