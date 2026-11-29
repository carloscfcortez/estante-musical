import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { errorMessage } from "@/lib/api";
import { instrumentLabel } from "@/lib/instruments";
import { useAddMember, useCancelInvite, useLeaveOrchestra, useMe, useOrchestra, useRemoveMember, useUpdateOrchestra } from "@/lib/queries";
import { Button, C, Input, s } from "@/lib/ui";

export default function OrchestraSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: o } = useOrchestra(id);
  const { data: me } = useMe();
  const update = useUpdateOrchestra(id);
  const add = useAddMember(id);
  const remove = useRemoveMember(id);
  const cancel = useCancelInvite(id);
  const leave = useLeaveOrchestra(id);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { if (o) { setName(o.name); setDescription(o.description ?? ""); } }, [o]);

  if (!o) return <View style={s.screen}><Stack.Screen options={{ title: "Configurações" }} /><Text style={[s.muted, s.pad]}>Carregando…</Text></View>;
  const isAdmin = o.role === "admin";

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setMsg(null);
    try { await fn(); if (ok) setMsg({ ok: true, text: ok }); } catch (e) { setMsg({ ok: false, text: await errorMessage(e) }); }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.pad, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "Configurações" }} />
      {msg && <Text style={msg.ok ? { color: C.ok, fontSize: 13 } : s.error}>{msg.text}</Text>}

      {isAdmin ? (
        <View style={s.card}>
          <Text style={s.h2}>Dados da orquestra</Text>
          <Input placeholder="Nome" value={name} onChangeText={setName} maxLength={120} />
          <Input placeholder="Descrição (opcional)" value={description} onChangeText={setDescription} />
          <Button title={update.isPending ? "Salvando…" : "Salvar"} disabled={update.isPending || !name.trim()}
            onPress={() => run(() => update.mutateAsync({ name, description }), "Salvo.")} />
        </View>
      ) : (
        <Text style={s.muted}>Só administradores podem alterar a orquestra.</Text>
      )}

      <View style={s.card}>
        <Text style={s.h2}>Membros ({o.members.length})</Text>
        {isAdmin && (
          <>
            <Input placeholder="E-mail do músico" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoCorrect={false} />
            <Button title="Adicionar" disabled={add.isPending || !email.trim()} onPress={() => run(async () => {
              const r = await add.mutateAsync(email);
              setEmail("");
              setMsg({ ok: true, text: r.status === "adicionado" ? `${email} foi adicionado.` : `${email} ainda não tem conta. O convite vale quando a pessoa entrar no app com esse e-mail.` });
            })} />
          </>
        )}
        {o.members.map((m) => {
          const canRemove = isAdmin && m.id !== me?.id && m.id !== o.created_by;
          return (
            <View key={m.id} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              {m.image ? <Image source={{ uri: m.image }} style={{ width: 32, height: 32, borderRadius: 16 }} /> : <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.border }} />}
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontWeight: "500" }} numberOfLines={1}>{m.name ?? m.email}{m.id === me?.id ? " (você)" : ""}</Text>
                <Text style={s.muted} numberOfLines={1}>{instrumentLabel(m.instrument) ?? m.email}</Text>
              </View>
              {m.role === "admin" ? <Text style={[s.badge, { backgroundColor: "#e0e7ff", color: C.primary }]}>admin</Text> : null}
              {canRemove ? (
                <Pressable hitSlop={8} onPress={() => Alert.alert("Remover membro", `Remover ${m.name ?? m.email} da orquestra?`, [
                  { text: "Cancelar", style: "cancel" },
                  { text: "Remover", style: "destructive", onPress: () => run(() => remove.mutateAsync(m.id)) },
                ])}>
                  <Text style={{ color: "#dc2626" }}>Remover</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {isAdmin && o.invites.length > 0 && (
          <>
            <Text style={[s.muted, { marginTop: 6 }]}>Convites pendentes</Text>
            {o.invites.map((i) => (
              <View key={i.email} style={{ flexDirection: "row", alignItems: "center" }}>
                <Text style={{ flex: 1, color: C.muted }} numberOfLines={1}>{i.email}</Text>
                <Text style={{ color: C.muted }} onPress={() => cancel.mutate(i.email)}>Cancelar</Text>
              </View>
            ))}
          </>
        )}
      </View>

      <Button title="Sair da orquestra" variant="ghost" onPress={() => Alert.alert("Sair", "Sair desta orquestra?", [
        { text: "Cancelar", style: "cancel" },
        { text: "Sair", style: "destructive", onPress: () => run(async () => { await leave.mutateAsync(); router.dismissAll(); }) },
      ])} />
    </ScrollView>
  );
}
