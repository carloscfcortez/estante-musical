import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { errorMessage } from "@/lib/api";
import { sendPasswordReset } from "@/lib/auth";
import { Button, Card, Input, s } from "@/lib/ui";
import { useTranslate } from "@tolgee/react";

// Pede o link por e-mail. O link abre a página de nova senha no site
// (depois de trocar, é só entrar no app com a nova senha).
export default function ForgotPassword() {
  const { t } = useTranslate();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Card>
        {sent ? (
          <>
            <Text>{t("auth.forgot.sent")}</Text>
            <Text style={s.muted}>{t("auth.forgot.checkSpamApp")}</Text>
            <Button title={t("auth.forgot.backToLogin")} onPress={() => router.back()} />
          </>
        ) : (
          <>
            <Text style={s.muted}>{t("auth.forgot.intro")}</Text>
            <Input placeholder={t("common.email")} autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
            {err && <Text style={s.error}>{err}</Text>}
            <Button title={busy ? t("common.sending") : t("auth.forgot.submit")} disabled={busy || !email} onPress={async () => {
              setErr(null); setBusy(true);
              try { await sendPasswordReset(email.trim()); setSent(true); }
              catch (e) { setErr((await errorMessage(e, t)) || null); }
              setBusy(false);
            }} />
          </>
        )}
      </Card>
    </ScrollView>
  );
}
