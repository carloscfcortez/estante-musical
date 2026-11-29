import { Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { WebView } from "react-native-webview";
import { getToken } from "@/lib/api";
import { API_URL } from "@/lib/config";
import { s } from "@/lib/ui";
import { useTranslate } from "@tolgee/react";
import { useLocale } from "@/i18n";

// Visualizador: reaproveita o leitor de PDF do web (pdf.js) em uma WebView.
// O token vai por JavaScript injetado, nunca pela URL.
export default function ScoreScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const { t } = useTranslate();
  const locale = useLocale();
  const inject = `window.__API_TOKEN = ${JSON.stringify(getToken() ?? "")}; true;`;
  return (
    <View style={s.screen}>
      <Stack.Screen options={{ title: title ?? t("score.title") }} />
      <WebView
        source={{ uri: `${API_URL}/embed/score/${id}?lang=${locale}` }}
        injectedJavaScriptBeforeContentLoaded={inject}
        startInLoadingState
        renderLoading={() => <ActivityIndicator style={{ marginTop: 40 }} />}
        allowsFullscreenVideo
        setSupportMultipleWindows={false}
      />
    </View>
  );
}
