import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { errorMessage } from "@/lib/api";
import { useTranslate } from "@tolgee/react";
import { instrumentLabel, roleDescription, roleLabel } from "@/i18n/labels";
import {
  useAddMember, useCancelInvite, useDeleteOrchestra, useLeaveOrchestra, useMe, useOrchestra,
  useRemoveMember, useSetMemberRole, useTransferOwnership, useUpdateOrchestra,
} from "@/lib/queries";
import { ASSIGNABLE_ROLES, ROLE_COLORS, ROLES } from "@/lib/roles";
import { Button, C, Input, s } from "@/lib/ui";
import PlanUsage from "@/components/PlanUsage";

function RoleBadge({ role }: { role: string }) {
  const { t } = useTranslate();
  return <Text style={[s.badge, { backgroundColor: ROLE_COLORS[role]?.bg, color: ROLE_COLORS[role]?.fg }]}>{roleLabel(t, role)}</Text>;
}

export default function OrchestraSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslate();
  const { data: o } = useOrchestra(id);
  const { data: me } = useMe();
  const update = useUpdateOrchestra(id);
  const add = useAddMember(id);
  const remove = useRemoveMember(id);
  const setRole = useSetMemberRole(id);
  const transfer = useTransferOwnership(id);
  const cancel = useCancelInvite(id);
  const leave = useLeaveOrchestra(id);
  const destroy = useDeleteOrchestra(id);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [confirmName, setConfirmName] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { if (o) { setName(o.name); setDescription(o.description ?? ""); } }, [o]);

  if (!o) return <View style={s.screen}><Stack.Screen options={{ title: t("settings.title") }} /><Text style={[s.muted, s.pad]}>{t("common.loading")}</Text></View>;
  const p = o.permissions;

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setMsg(null);
    try { await fn(); if (ok) setMsg({ ok: true, text: ok }); } catch (e) { setMsg({ ok: false, text: await errorMessage(e, t) }); }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.pad, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t("settings.title") }} />
      {msg && <Text style={msg.ok ? { color: C.ok, fontSize: 13 } : s.error}>{msg.text}</Text>}

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Text style={s.muted}>{t("settings.yourRole")}</Text><RoleBadge role={o.role} />
        <Text style={[s.muted, { flexBasis: "100%" }]}>{roleDescription(t, o.role)}</Text>
      </View>

      {p.manageOrchestra && (
        <View style={s.card}>
          <Text style={s.h2}>{t("settings.orchestraData")}</Text>
          <Input placeholder={t("common.name")} value={name} onChangeText={setName} maxLength={120} />
          <Input placeholder={t("settings.descriptionOptional")} value={description} onChangeText={setDescription} />
          <Button title={update.isPending ? t("common.saving") : t("common.save")} disabled={update.isPending || !name.trim()}
            onPress={() => run(() => update.mutateAsync({ name, description }), t("common.savedShort"))} />
        </View>
      )}

      <View style={s.card}>
        <Text style={s.h2}>{t("orchestra.membersCount", { count: o.members.length })}</Text>
        {p.manageMembers && (
          <>
            <Input placeholder={t("settings.memberEmailPlaceholder")} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoCorrect={false} />
            <Button title={t("settings.add")} disabled={add.isPending || !email.trim()} onPress={() => run(async () => {
              const r = await add.mutateAsync(email);
              setEmail("");
              setMsg({ ok: true, text: r.status === "added" ? t("settings.memberAdded", { email }) : t("settings.invitePending", { email }) });
            })} />
          </>
        )}
        {o.members.map((m) => {
          const editable = p.manageMembers && m.id !== me?.id && m.role !== "owner";
          const who = m.name ?? m.email;
          return (
            <View key={m.id} style={{ gap: 6, paddingVertical: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                {m.image ? <Image source={{ uri: m.image }} style={{ width: 32, height: 32, borderRadius: 16 }} /> : <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.border }} />}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontWeight: "500" }} numberOfLines={1}>{who}{m.id === me?.id ? t("common.youSuffix") : ""}</Text>
                  <Text style={s.muted} numberOfLines={1}>{instrumentLabel(t, m.instrument) ?? m.email}</Text>
                </View>
                {editable ? (
                  <Pressable hitSlop={8} onPress={() => Alert.alert(t("settings.removeMemberTitle"), t("settings.confirmRemove", { name: who }), [
                    { text: t("common.cancel"), style: "cancel" },
                    { text: t("common.remove"), style: "destructive", onPress: () => run(() => remove.mutateAsync(m.id)) },
                  ])}>
                    <Text style={{ color: "#dc2626" }}>{t("common.remove")}</Text>
                  </Pressable>
                ) : <RoleBadge role={m.role} />}
              </View>
              {editable && (
                <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", marginLeft: 42 }}>
                  {ASSIGNABLE_ROLES.map((r) => {
                    const on = m.role === r;
                    return (
                      <Pressable key={r} disabled={on || setRole.isPending} onPress={() => run(() => setRole.mutateAsync({ userId: m.id, role: r }))}
                        style={[s.chip, { paddingVertical: 4, paddingHorizontal: 10 }, on && { backgroundColor: C.primary, borderColor: C.primary }]}>
                        <Text style={{ fontSize: 12, color: on ? "#fff" : C.text }}>{roleLabel(t, r)}</Text>
                      </Pressable>
                    );
                  })}
                  {p.transferOwnership && (
                    <Text style={{ fontSize: 12, color: C.muted, alignSelf: "center", marginLeft: 4 }} onPress={() =>
                      Alert.alert(t("settings.transferTitle"), t("settings.confirmTransferApp", { name: who }), [
                        { text: t("common.cancel"), style: "cancel" },
                        { text: t("settings.transfer"), style: "destructive", onPress: () => run(() => transfer.mutateAsync(m.id), t("settings.transferred")) },
                      ])}>{t("settings.makeOwner")}</Text>
                  )}
                </View>
              )}
            </View>
          );
        })}
        {p.manageMembers && o.invites.length > 0 && (
          <>
            <Text style={[s.muted, { marginTop: 6 }]}>{t("settings.pendingInvites")}</Text>
            {o.invites.map((i) => (
              <View key={i.email} style={{ flexDirection: "row", alignItems: "center" }}>
                <Text style={{ flex: 1, color: C.muted }} numberOfLines={1}>{i.email}</Text>
                <Text style={{ color: C.muted }} onPress={() => cancel.mutate(i.email)}>{t("common.cancel")}</Text>
              </View>
            ))}
          </>
        )}
      </View>

      {o.plan && <PlanUsage info={o.plan} />}

      <View style={s.card}>
        <Text style={s.h2}>{t("settings.whatRolesCanDo")}</Text>
        {ROLES.map((r) => <Text key={r} style={s.muted}><Text style={{ fontWeight: "600", color: C.text }}>{roleLabel(t, r)}:</Text> {roleDescription(t, r)}</Text>)}
      </View>

      {o.role !== "owner" && (
        <Button title={t("settings.leaveTitle")} variant="ghost" onPress={() => Alert.alert(t("settings.leave"), t("settings.confirmLeave"), [
          { text: t("common.cancel"), style: "cancel" },
          { text: t("settings.leave"), style: "destructive", onPress: () => run(async () => { await leave.mutateAsync(); router.dismissAll(); }) },
        ])} />
      )}

      {p.deleteOrchestra && (
        <View style={[s.card, { borderColor: "#fecaca" }]}>
          <Text style={[s.h2, { color: "#b91c1c" }]}>{t("settings.deleteTitle")}</Text>
          <Text style={s.muted}>{t("settings.deleteHint")}</Text>
          <Input placeholder={t("settings.deleteConfirmPlaceholder", { name: o.name })} value={confirmName} onChangeText={setConfirmName} autoCorrect={false} />
          <Button title={t("settings.deleteSubmit")} variant="ghost" disabled={confirmName.trim() !== o.name || destroy.isPending}
            onPress={() => run(async () => { await destroy.mutateAsync(); router.dismissAll(); })} />
        </View>
      )}
    </ScrollView>
  );
}
