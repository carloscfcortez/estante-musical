import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { INSTRUMENTS } from "@/lib/instruments";
import { useMe, useUpdateMe } from "@/lib/queries";
import { Button, C, Card, Input, s } from "@/lib/ui";

export default function Perfil() {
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
        <Text style={s.h2}>Nome</Text>
        <Input value={name} onChangeText={setName} />
        <Text style={s.h2}>Instrumento que eu toco</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {INSTRUMENTS.map((i) => <Chip key={i.key} label={i.label} active={inst === i.key} onPress={() => setInst(inst === i.key ? "" : i.key)} />)}
        </View>
        {inst ? (
          <>
            <Text style={s.h2}>Parte (opcional)</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {["", "1", "2", "3"].map((p) => <Chip key={p} label={p ? `${p}ª` : "—"} active={part === p} onPress={() => setPart(p)} />)}
            </View>
          </>
        ) : null}
        <Text style={s.muted}>Na busca, as partituras do seu instrumento aparecem primeiro.</Text>
        <Button title={saved ? "Salvo ✓" : "Salvar"} disabled={update.isPending} onPress={async () => {
          await update.mutateAsync({ name, instrument: inst ? (part ? `${inst}:${part}` : inst) : null });
          setSaved(true); setTimeout(() => setSaved(false), 2000);
        }} />
      </Card>
      <Button title="Sair" variant="ghost" onPress={signOut} />
    </ScrollView>
  );
}
