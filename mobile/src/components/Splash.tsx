import { ActivityIndicator, Image, Text, View } from "react-native";
import { useTranslate } from "@tolgee/react";
import { C } from "@/lib/ui";

// Tela de abertura do app (enquanto carrega o login). Igual à splash nativa:
// fundo branco e o logo no centro, com o nome e um indicador logo abaixo.
export default function Splash() {
  const { t } = useTranslate();
  return (
    <View style={{ flex: 1, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
      <Image source={require("../../assets/splash-icon.png")} style={{ width: 160, height: 160 }} accessibilityIgnoresInvertColors />
      <View style={{ position: "absolute", top: "50%", marginTop: 100, left: 24, right: 24, alignItems: "center", gap: 6 }}>
        <Text style={{ fontSize: 22, fontWeight: "700", color: C.text, textAlign: "center" }}>{t("common.appName")}</Text>
        <Text style={{ fontSize: 14, color: C.muted, textAlign: "center" }}>{t("auth.tagline")}</Text>
        <ActivityIndicator color={C.primary} style={{ marginTop: 12 }} />
      </View>
    </View>
  );
}
