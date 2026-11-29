import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DEV_LOGIN, GOOGLE } from "@/lib/config";
import { Button, Card, Input, s } from "@/lib/ui";

WebBrowser.maybeCompleteAuthSession();

// Login com Google: o app recebe o id_token e troca por um token da nossa API.
export default function Login() {
  const { signIn } = useAuth();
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
    if (response?.type !== "success") return;
    const idToken = response.params.id_token;
    api.post("auth/mobile", { json: { idToken } }).json<{ token: string }>()
      .then((r) => signIn(r.token))
      .catch(async (e) => setErr(await errorMessage(e)));
  }, [response, signIn]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.pad, { flexGrow: 1, justifyContent: "center" }]} keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: "center", marginBottom: 24 }}>
        <Text style={{ fontSize: 56 }}>🎼</Text>
        <Text style={s.h1}>Estante Musical</Text>
        <Text style={s.muted}>Orquestra e louvores, tudo em um lugar.</Text>
      </View>
      {googleConfigured && (
        <>
          <Button title="Entrar com Google" variant="ghost" disabled={!request} onPress={() => promptAsync()} />
          <Text style={[s.muted, { textAlign: "center" }]}>ou</Text>
        </>
      )}
      <Card>
        <Input placeholder="E-mail" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={loginEmail} onChangeText={setLoginEmail} />
        <Input placeholder="Senha" secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} />
        <Button title={busy ? "Entrando…" : "Entrar"} disabled={busy || !loginEmail || !password} onPress={async () => {
          setErr(null); setBusy(true);
          try {
            const r = await api.post("auth/mobile", { json: { email: loginEmail, password } }).json<{ token: string }>();
            await signIn(r.token);
          } catch (e) { setErr(await errorMessage(e)); }
          setBusy(false);
        }} />
        <Text onPress={() => router.push({ pathname: "/esqueci-senha", params: { email: loginEmail } })} style={{ color: "#4f46e5", textAlign: "center" }}>
          Esqueci minha senha
        </Text>
      </Card>
      <Text style={[s.muted, { textAlign: "center" }]}>
        Ainda não tem conta? <Text onPress={() => router.push("/cadastro")} style={{ color: "#4f46e5", fontWeight: "600" }}>Criar conta</Text>
      </Text>
      {DEV_LOGIN && (
        <Card>
          <Text style={s.muted}>Login de teste (somente desenvolvimento)</Text>
          <Input placeholder="voce@exemplo.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <Button title="Entrar para testar" variant="ghost" onPress={async () => {
            try { const r = await api.post("auth/mobile", { json: { devEmail: email } }).json<{ token: string }>(); await signIn(r.token); }
            catch (e) { setErr(await errorMessage(e)); }
          }} />
        </Card>
      )}
      {err && <Text style={[s.error, { textAlign: "center" }]}>{err}</Text>}
    </ScrollView>
  );
}
