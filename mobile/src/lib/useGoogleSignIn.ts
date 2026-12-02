import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { useEffect } from "react";
import { useTranslate } from "@tolgee/react";
import { errorMessage } from "@/lib/api";
import { signInWithGoogleIdToken } from "@/lib/auth";
import { GOOGLE } from "@/lib/config";

WebBrowser.maybeCompleteAuthSession();

// Google does not accept Expo Go's exp:// redirect; Google sign-in only works in a development build.
const IN_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Google sign-in (or sign-up): the Google id_token signs in to Firebase Authentication. */
export function useGoogleSignIn(onError: (message: string) => void, onSuccess?: () => void) {
  const { t } = useTranslate();
  const configured = !!(GOOGLE.webClientId || GOOGLE.iosClientId || GOOGLE.androidClientId);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: GOOGLE.webClientId,
    iosClientId: GOOGLE.iosClientId,
    androidClientId: GOOGLE.androidClientId,
  });

  useEffect(() => {
    if (response) console.log(`[login] Google: ${response.type}`);
    if (response?.type !== "success") return;
    // On iOS/Android the id_token may come in `authentication` (code flow) instead of `params`.
    const idToken = response.params.id_token ?? response.authentication?.idToken;
    if (!idToken) { onError(t("errors.googleNoToken")); return; }
    signInWithGoogleIdToken(idToken)
      .then(() => onSuccess?.())
      .catch(async (e) => { const m = await errorMessage(e, t); if (m) onError(m); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  const start = () => {
    if (IN_EXPO_GO) { onError(t("auth.login.googleNeedsDevBuild")); return; }
    promptAsync();
  };
  return { configured, ready: !!request, start };
}
