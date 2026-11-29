import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { INSTRUMENTS } from "@/lib/instruments";
import { useTranslate } from "@tolgee/react";
import { instrumentLabel } from "@/i18n/labels";
import LanguagePicker from "@/components/LanguagePicker";
import { useMe, useUpdateMe } from "@/lib/queries";
import { Button, C, Card, Input, s } from "@/lib/ui";

export default function Profile() {
  const { t } = useTranslate();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const { signOut } = useAuth();
  const [name, setName] = useState("");
  const [inst, setInst] = useState("");
  const [part, setPart] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!me) return;
    setName(me.name ?? "");
    const [k, p] = (me.instrument ?? "").split(":");
    setInst(k ?? ""); setPart(p ?? "");
  }, [me]);

  const Chip = ({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: C.primary, borderColor: C.primary }]}>
      <Text style={{ color: active ? "#fff" : C.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Card>
        <Text style={s.muted}>{me?.email}</Text>
        <Text style={s.h2}>{t("common.name")}</Text>
        <Input value={name} onChangeText={setName} />
        <Text style={s.h2}>{t("profile.instrument")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {INSTRUMENTS.map((i) => <Chip key={i.key} label={instrumentLabel(t, i.key) ?? i.key} active={inst === i.key} onPress={() => setInst(inst === i.key ? "" : i.key)} />)}
        </View>
        {inst ? (
          <>
            <Text style={s.h2}>{t("profile.part")}</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {["", "1", "2", "3"].map((p) => <Chip key={p} label={p ? t("instrument.partOrdinal", { n: Number(p) }) : "—"} active={part === p} onPress={() => setPart(p)} />)}
            </View>
          </>
        ) : null}
        <Text style={s.muted}>{t("profile.hintApp")}</Text>
        <Button title={saved ? t("common.saved") : t("common.save")} disabled={update.isPending} onPress={async () => {
          await update.mutateAsync({ name, instrument: inst ? (part ? `${inst}:${part}` : inst) : null });
          setSaved(true); setTimeout(() => setSaved(false), 2000);
        }} />
        <Button title={t("common.back")} variant="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
      </Card>
      <Card><LanguagePicker /></Card>
      <Button title={t("common.signOut")} variant="ghost" onPress={signOut} />
    </ScrollView>
  );
}
