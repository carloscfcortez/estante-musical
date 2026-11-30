import { router, Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { getToken } from "@/lib/api";
import { API_URL } from "@/lib/config";
import { C, FavoriteStar, s } from "@/lib/ui";
import { useScore, useToggleFavorite } from "@/lib/queries";
import { useTranslate } from "@tolgee/react";
import { useLocale } from "@/i18n";

// Visualizador: reaproveita o leitor de PDF do web (pdf.js) em uma WebView.
// O token vai por JavaScript injetado, nunca pela URL.
export default function ScoreScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const { t } = useTranslate();
  const locale = useLocale();
  const { data: score } = useScore(id);
  const toggle = useToggleFavorite();
  const fav = toggle.isPending ? !score?.favorite : !!score?.favorite;
  const inject = `window.__API_TOKEN = ${JSON.stringify(getToken() ?? "")}; true;`;
  return (
    <View style={s.screen}>
      <Stack.Screen options={{
        title: title ?? t("score.title"),
        headerRight: () => score ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <FavoriteStar on={fav} disabled={toggle.isPending} label={fav ? t("favorites.remove") : t("favorites.add")}
              onPress={() => toggle.mutate({ id, favorite: !score.favorite })} />
            <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={score.can_edit ? t("editScore.edit") : t("collections.title")}
              onPress={() => router.push({ pathname: "/scores/details", params: { id } })}>
              <Text style={{ color: C.primary, fontSize: 15 }}>{score.can_edit ? t("editScore.edit") : t("collections.title")}</Text>
            </Pressable>
          </View>
        ) : null,
      }} />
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
