import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Image, ScrollView, Text, View } from "react-native";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DEV_LOGIN, GOOGLE } from "@/lib/config";
import { Button, Card, Input, s } from "@/lib/ui";
import { useTranslate } from "@tolgee/react";
import LanguagePicker from "./LanguagePicker";

WebBrowser.maybeCompleteAuthSession();

// O Google não aceita o redirect exp:// do Expo Go; o login com Google só funciona num development build.
const IN_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Login com Google: o app recebe o id_token e troca por um token da nossa API.
export default function Login() {
  const { signIn } = useAuth();
  const { t } = useTranslate();
  const [err, setErr] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const googleConfigured = !!(GOOGLE.webClientId || GOOGLE.iosClientId || GOOGLE.androidClientId);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: GOOGLE.webClientId,
    iosClientId: GOOGLE.iosClientId,
    androidClientId: GOOGLE.androidClientId,
  });

  useEffect(() => {
    if (response) console.log(`[login] Google respondeu: ${response.type}`);
    if (response?.type !== "success") return;
    // No iOS/Android o id_token pode vir em `authentication` (fluxo com code) em vez de `params`.
    const idToken = response.params.id_token ?? response.authentication?.idToken;
    if (!idToken) { setErr(t("errors.googleNoToken")); return; }
    api.post("auth/mobile", { json: { idToken } }).json<{ token: string }>()
      .then((r) => signIn(r.token))
      .catch(async (e) => setErr(await errorMessage(e, t)));
  }, [response, signIn, t]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.pad, { flexGrow: 1, justifyContent: "center" }]} keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: "center", marginBottom: 24 }}>
        <Image source={require("../../assets/logo.png")} style={{ width: 72, height: 72, marginBottom: 8 }} accessibilityIgnoresInvertColors />
        <Text style={s.h1}>{t("common.appName")}</Text>
        <Text style={s.muted}>{t("auth.tagline")}</Text>
      </View>
      {googleConfigured && (
        <>
          <Button title={t("auth.login.withGoogle")} variant="ghost" disabled={!request} onPress={() => {
            if (IN_EXPO_GO) { setErr(t("auth.login.googleNeedsDevBuild")); return; }
            promptAsync();
          }} />
          <Text style={[s.muted, { textAlign: "center" }]}>{t("common.or")}</Text>
        </>
      )}
      <Card>
        <Input placeholder={t("common.email")} autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={loginEmail} onChangeText={setLoginEmail} />
        <Input placeholder={t("common.password")} secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} />
        <Button title={busy ? t("auth.login.submitting") : t("auth.login.submit")} disabled={busy || !loginEmail || !password} onPress={async () => {
          setErr(null); setBusy(true);
          try {
            const r = await api.post("auth/mobile", { json: { email: loginEmail, password } }).json<{ token: string }>();
            await signIn(r.token);
          } catch (e) { setErr(await errorMessage(e, t)); }
          setBusy(false);
        }} />
        <Text onPress={() => router.push({ pathname: "/forgot-password", params: { email: loginEmail } })} style={{ color: "#4f46e5", textAlign: "center" }}>
          {t("auth.login.forgotPassword")}
        </Text>
      </Card>
      <Text style={[s.muted, { textAlign: "center" }]}>
        {t("auth.login.noAccount")} <Text onPress={() => router.push("/signup")} style={{ color: "#4f46e5", fontWeight: "600" }}>{t("auth.login.createAccount")}</Text>
      </Text>
      {DEV_LOGIN && (
        <Card>
          <Text style={s.muted}>{t("auth.login.devTitle")}</Text>
          <Input placeholder={t("auth.login.devPlaceholder")} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <Button title={t("auth.login.devSubmit")} variant="ghost" onPress={async () => {
            try { const r = await api.post("auth/mobile", { json: { devEmail: email } }).json<{ token: string }>(); await signIn(r.token); }
            catch (e) { setErr(await errorMessage(e, t)); }
          }} />
        </Card>
      )}
      {err && <Text style={[s.error, { textAlign: "center" }]}>{err}</Text>}
      <View style={{ alignItems: "center" }}><LanguagePicker /></View>
    </ScrollView>
  );
}
