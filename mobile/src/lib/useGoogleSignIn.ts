import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { useEffect } from "react";
import { useTranslate } from "@tolgee/react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { GOOGLE } from "@/lib/config";

WebBrowser.maybeCompleteAuthSession();

// O Google não aceita o redirect exp:// do Expo Go; o login com Google só funciona num development build.
const IN_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Login (ou cadastro) com Google: recebe o id_token e troca por um token da nossa API. */
export function useGoogleSignIn(onError: (message: string) => void, onSuccess?: () => void) {
  const { signIn } = useAuth();
  const { t } = useTranslate();
  const configured = !!(GOOGLE.webClientId || GOOGLE.iosClientId || GOOGLE.androidClientId);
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
    if (!idToken) { onError(t("errors.googleNoToken")); return; }
    api.post("auth/mobile", { json: { idToken } }).json<{ token: string }>()
      .then(async (r) => { await signIn(r.token); onSuccess?.(); })
      .catch(async (e) => onError(await errorMessage(e, t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  const start = () => {
    if (IN_EXPO_GO) { onError(t("auth.login.googleNeedsDevBuild")); return; }
    promptAsync();
  };
  return { configured, ready: !!request, start };
}
