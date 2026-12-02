import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { errorMessage } from "@/lib/api";
import { signUpWithPassword } from "@/lib/auth";
import AppleSignIn from "@/components/AppleSignIn";
import { Button, Card, GoogleButton, Input, s } from "@/lib/ui";
import { useGoogleSignIn } from "@/lib/useGoogleSignIn";
import { useTranslate } from "@tolgee/react";

// Sign-up with Google, Apple (iOS) or e-mail and password; the new account is signed in right away.
export default function Signup() {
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
    if (password.length < 8) return setErr(t("errors.passwordTooShort"));
    setBusy(true);
    try {
      await signUpWithPassword(name.trim(), email.trim(), password);
      router.replace("/");
    } catch (e) {
      setErr((await errorMessage(e, t)) || null);
    }
    setBusy(false);
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      {google.configured && (
        <GoogleButton title={t("auth.signup.withGoogle")} disabled={!google.ready} onPress={() => { setErr(null); google.start(); }} />
      )}
      <AppleSignIn mode="signup" onError={setErr} onSuccess={() => router.replace("/")} />
      <Text style={[s.muted, { textAlign: "center" }]}>{t("common.or")}</Text>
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
