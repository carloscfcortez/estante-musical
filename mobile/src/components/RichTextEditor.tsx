import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { WebView } from "react-native-webview";
import { API_URL } from "@/lib/config";
import { useLocale } from "@/i18n";
import { C } from "@/lib/ui";

// Editor de texto formatado (letra/cifra). Reaproveita o editor do web (/embed/editor) numa WebView,
// então colar texto com formatação e a barra de ferramentas funcionam igual nos dois.
// O conteúdo inicial vai por JavaScript injetado; cada mudança volta como { type: "change", html }.
export default function RichTextEditor({ initialHtml = "", onChange, height = 340 }: {
  initialHtml?: string; onChange: (html: string) => void; height?: number;
}) {
  const locale = useLocale();
  const [initial] = useState(initialHtml); // só no primeiro render: a WebView guarda o estado depois disso
  const inject = `window.__EDITOR_HTML = ${JSON.stringify(initial)}; true;`;
  return (
    <View style={{ height, borderWidth: 1, borderColor: C.border, borderRadius: 8, overflow: "hidden", backgroundColor: "#fff" }}>
      <WebView
        source={{ uri: `${API_URL}/embed/editor?lang=${locale}` }}
        injectedJavaScriptBeforeContentLoaded={inject}
        onMessage={(e) => {
          if (!e.nativeEvent.url.startsWith(API_URL)) return;
          try {
            const m = JSON.parse(e.nativeEvent.data) as { type?: string; html?: string };
            if (m.type === "change") onChange(m.html ?? "");
          } catch { /* mensagem desconhecida */ }
        }}
        startInLoadingState
        renderLoading={() => <ActivityIndicator style={{ marginTop: 40 }} />}
        nestedScrollEnabled
        keyboardDisplayRequiresUserAction={false}
        setSupportMultipleWindows={false}
      />
    </View>
  );
}
