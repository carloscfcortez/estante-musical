import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { api, errorMessage } from "@/lib/api";
import { Button, Card, Input, s } from "@/lib/ui";

// Pede o link por e-mail. O link abre a página de nova senha no site
// (depois de trocar, é só entrar no app com a nova senha).
export default function EsqueciSenha() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [sent, setSent] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Card>
        {sent ? (
          <>
            <Text>{sent}</Text>
            <Text style={s.muted}>Abra o link do e-mail, crie a nova senha e volte para entrar. Confira também o spam. O link vale por 1 hora.</Text>
            <Button title="Voltar para entrar" onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Text style={s.muted}>Informe o e-mail da sua conta. Enviaremos um link para criar uma nova senha.</Text>
            <Input placeholder="E-mail" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
            {err && <Text style={s.error}>{err}</Text>}
            <Button title={busy ? "Enviando…" : "Enviar link"} disabled={busy || !email} onPress={async () => {
              setErr(null); setBusy(true);
              try { const r = await api.post("auth/senha/esqueci", { json: { email } }).json<{ message: string }>(); setSent(r.message); }
              catch (e) { setErr(await errorMessage(e)); }
              setBusy(false);
            }} />
          </>
        )}
      </Card>
    </ScrollView>
  );
}
