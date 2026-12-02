import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { errorMessage } from "@/lib/api";
import { appleSignInAvailable, signInWithApple } from "@/lib/auth";
import { useTranslate } from "@tolgee/react";

// Apple's own "Sign in with Apple" button (iOS only; App Store guideline 4.8).
export default function AppleSignIn({ mode, onError, onSuccess }: {
  mode: "login" | "signup"; onError: (m: string | null) => void; onSuccess?: () => void;
}) {
  const { t } = useTranslate();
  const [available, setAvailable] = useState(false);
  useEffect(() => { if (Platform.OS === "ios") appleSignInAvailable().then(setAvailable); }, []);
  if (!available) return null;
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={mode === "signup" ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={22}
      style={{ height: 44, width: "100%" }}
      onPress={async () => {
        onError(null);
        try { await signInWithApple(); onSuccess?.(); }
        catch (e) { onError((await errorMessage(e, t)) || null); }
      }}
    />
  );
}
