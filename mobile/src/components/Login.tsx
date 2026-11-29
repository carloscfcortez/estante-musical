import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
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
    <View style={[s.screen, s.pad, { justifyContent: "center" }]}>
      <View style={{ alignItems: "center", marginBottom: 24 }}>
        <Text style={{ fontSize: 56 }}>🎼</Text>
        <Text style={s.h1}>Estante Musical</Text>
        <Text style={s.muted}>Orquestra e louvores, tudo em um lugar.</Text>
      </View>
      {googleConfigured ? (
        <Button title="Entrar com Google" disabled={!request} onPress={() => promptAsync()} />
      ) : (
        <Text style={[s.muted, { textAlign: "center" }]}>Login Google não configurado (veja mobile/.env.example).</Text>
      )}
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
      {err && <Text style={s.error}>{err}</Text>}
    </View>
  );
}
