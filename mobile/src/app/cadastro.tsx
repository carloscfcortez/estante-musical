import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Input, s } from "@/lib/ui";

// Cadastro com e-mail e senha; ao criar, já entra na conta.
export default function Cadastro() {
  const { signIn } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErr(null);
    if (password !== confirm) return setErr("As senhas não conferem.");
    setBusy(true);
    try {
      await api.post("auth/cadastro", { json: { name, email, password } });
      const r = await api.post("auth/mobile", { json: { email, password } }).json<{ token: string }>();
      await signIn(r.token);
      router.replace("/");
    } catch (e) {
      setErr(await errorMessage(e));
    }
    setBusy(false);
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Card>
        <Input placeholder="Nome" autoComplete="name" value={name} onChangeText={setName} />
        <Input placeholder="E-mail" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Input placeholder="Senha (mínimo 8 caracteres)" secureTextEntry autoComplete="new-password" value={password} onChangeText={setPassword} />
        <Input placeholder="Confirmar senha" secureTextEntry autoComplete="new-password" value={confirm} onChangeText={setConfirm} />
        {err && <Text style={s.error}>{err}</Text>}
        <Button title={busy ? "Criando…" : "Criar conta"} disabled={busy || !name || !email || !password} onPress={submit} />
      </Card>
    </ScrollView>
  );
}
