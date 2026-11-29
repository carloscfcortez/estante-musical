import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, GoogleButton, Input, s } from "@/lib/ui";
import { useGoogleSignIn } from "@/lib/useGoogleSignIn";
import { useTranslate } from "@tolgee/react";

// Cadastro com e-mail e senha; ao criar, já entra na conta.
export default function Signup() {
  const { signIn } = useAuth();
  const { t } = useTranslate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const google = useGoogleSignIn(setErr, () => router.replace("/"));

  async function submit() {
    setErr(null);
    if (password !== confirm) return setErr(t("auth.passwordMismatch"));
    setBusy(true);
    try {
      await api.post("auth/signup", { json: { name, email, password } });
      const r = await api.post("auth/mobile", { json: { email, password } }).json<{ token: string }>();
      await signIn(r.token);
      router.replace("/");
    } catch (e) {
      setErr(await errorMessage(e, t));
    }
    setBusy(false);
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      {google.configured && (
        <>
          <GoogleButton title={t("auth.signup.withGoogle")} disabled={!google.ready} onPress={() => { setErr(null); google.start(); }} />
          <Text style={[s.muted, { textAlign: "center" }]}>{t("common.or")}</Text>
        </>
      )}
      <Card>
        <Input placeholder={t("common.name")} autoComplete="name" value={name} onChangeText={setName} />
        <Input placeholder={t("common.email")} autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Input placeholder={t("auth.signup.passwordHint")} secureTextEntry autoComplete="new-password" value={password} onChangeText={setPassword} />
        <Input placeholder={t("auth.signup.confirmPassword")} secureTextEntry autoComplete="new-password" value={confirm} onChangeText={setConfirm} />
        {err && <Text style={s.error}>{err}</Text>}
        <Button title={busy ? t("auth.signup.submitting") : t("auth.signup.submit")} disabled={busy || !name || !email || !password} onPress={submit} />
      </Card>
    </ScrollView>
  );
}
