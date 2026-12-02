import { useState } from "react";
import { router } from "expo-router";
import { Image, ScrollView, Text, View } from "react-native";
import { errorMessage } from "@/lib/api";
import { signInWithPassword } from "@/lib/auth";
import AppleSignIn from "./AppleSignIn";
import { useGoogleSignIn } from "@/lib/useGoogleSignIn";
import { Button, Card, GoogleButton, Input, s } from "@/lib/ui";
import { useTranslate } from "@tolgee/react";
import LanguagePicker from "./LanguagePicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";


// Sign-in with Firebase Authentication: Google, Apple (iOS) or e-mail and password.
export default function Login() {
  const { t } = useTranslate();
  const [err, setErr] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const google = useGoogleSignIn(setErr);
  const insets = useSafeAreaInsets();

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.pad, { flexGrow: 1, justifyContent: "center", paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]} keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: "center", marginBottom: 24 }}>
        <Image source={require("../../assets/logo.png")} style={{ width: 88, height: 88, marginBottom: 10 }} accessibilityIgnoresInvertColors />
        <Text style={[s.h1, { textAlign: "center" }]}>{t("common.appName")}</Text>
        <Text style={[s.muted, { textAlign: "center" }]}>{t("auth.tagline")}</Text>
      </View>
      {google.configured && (
        <GoogleButton title={t("auth.login.withGoogle")} disabled={!google.ready} onPress={() => { setErr(null); google.start(); }} />
      )}
      <AppleSignIn mode="login" onError={setErr} />
      <Text style={[s.muted, { textAlign: "center" }]}>{t("common.or")}</Text>
      <Card>
        <Input placeholder={t("common.email")} autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={loginEmail} onChangeText={setLoginEmail} />
        <Input placeholder={t("common.password")} secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} />
        <Button title={busy ? t("auth.login.submitting") : t("auth.login.submit")} disabled={busy || !loginEmail || !password} onPress={async () => {
          setErr(null); setBusy(true);
          try { await signInWithPassword(loginEmail.trim(), password); }
          catch (e) { setErr((await errorMessage(e, t)) || null); }
          setBusy(false);
        }} />
        <Text onPress={() => router.push({ pathname: "/forgot-password", params: { email: loginEmail } })} style={{ color: "#4f46e5", textAlign: "center" }}>
          {t("auth.login.forgotPassword")}
        </Text>
      </Card>
      <Text style={[s.muted, { textAlign: "center" }]}>
        {t("auth.login.noAccount")} <Text onPress={() => router.push("/signup")} style={{ color: "#4f46e5", fontWeight: "600" }}>{t("auth.login.createAccount")}</Text>
      </Text>
      {err && <Text style={[s.error, { textAlign: "center" }]}>{err}</Text>}
      <View style={{ alignItems: "center" }}><LanguagePicker /></View>
    </ScrollView>
  );
}
