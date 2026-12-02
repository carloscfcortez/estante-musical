import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword, GoogleAuthProvider, OAuthProvider, onIdTokenChanged, sendPasswordResetEmail,
  signInWithCredential, signInWithEmailAndPassword, signOut as firebaseSignOut, updateProfile, type User,
} from "firebase/auth";
import { HTTPError } from "ky";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setToken as setApiToken } from "./api";
import { firebaseAuth } from "./firebase";

// Session = Firebase Authentication user. `token` is the current Firebase ID token (the API's Bearer token).
// While a sign-in is in progress the new user is only published after our API accepted it
// (POST /api/auth/session), so an error (e.g. e-mail of an older account) stays on the login screen.
type Auth = { token: string | null; ready: boolean; signOut: () => Promise<void> };
const Ctx = createContext<Auth>(null as unknown as Auth);

let signingIn = false;
let publish: ((t: string | null) => void) | null = null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    publish = (t) => { setApiToken(t); setToken(t); };
    const unsubscribe = onIdTokenChanged(firebaseAuth(), async (u) => {
      const t = u ? await u.getIdToken().catch(() => null) : null;
      setApiToken(t);
      if (!signingIn) setToken(t);
      setReady(true);
    });
    return () => { unsubscribe(); publish = null; };
  }, []);

  const signOut = useCallback(async () => { await firebaseSignOut(firebaseAuth()); }, []);
  return <Ctx.Provider value={{ token, ready, signOut }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** Runs a Firebase sign-in, registers it with our API, and only then shows the signed-in app. */
async function signInWith(fn: () => Promise<User>, name?: string) {
  signingIn = true;
  let user: User | null = null;
  try {
    user = await fn();
    const idToken = await user.getIdToken();
    await api.post("auth/session", { json: { idToken, name } });
    publish?.(idToken);
  } catch (e) {
    // New e-mail/password user that the API refused (e-mail of an older account): remove it again.
    if (user && name && e instanceof HTTPError && e.response.status === 409) await user.delete().catch(() => undefined);
    await firebaseSignOut(firebaseAuth()).catch(() => undefined);
    throw e;
  } finally {
    signingIn = false;
  }
}

export const signInWithGoogleIdToken = (idToken: string) =>
  signInWith(async () => (await signInWithCredential(firebaseAuth(), GoogleAuthProvider.credential(idToken))).user);

export const appleSignInAvailable = () => AppleAuthentication.isAvailableAsync().catch(() => false);

export async function signInWithApple() {
  const rawNonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  const apple = await AppleAuthentication.signInAsync({
    requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    nonce: hashed,
  });
  if (!apple.identityToken) throw new FirebaseError("auth/invalid-credential", "Apple returned no identity token");
  // Apple sends the name only on the first sign-in.
  const name = [apple.fullName?.givenName, apple.fullName?.familyName].filter(Boolean).join(" ") || undefined;
  const credential = new OAuthProvider("apple.com").credential({ idToken: apple.identityToken, rawNonce });
  await signInWith(async () => (await signInWithCredential(firebaseAuth(), credential)).user, name);
}

const WRONG_PASSWORD = new Set(["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"]);

export async function signInWithPassword(email: string, password: string) {
  await signInWith(async () => {
    try {
      return (await signInWithEmailAndPassword(firebaseAuth(), email, password)).user;
    } catch (e) {
      if (!(e instanceof FirebaseError && WRONG_PASSWORD.has(e.code))) throw e;
      // Accounts created before Firebase: the server checks the old password and moves the account.
      const moved = await api.post("auth/password/legacy", { json: { email, password } }).then(() => true, () => false);
      if (!moved) throw e;
      return (await signInWithEmailAndPassword(firebaseAuth(), email, password)).user;
    }
  });
}

export async function signUpWithPassword(name: string, email: string, password: string) {
  await signInWith(async () => {
    const { user } = await createUserWithEmailAndPassword(firebaseAuth(), email, password);
    await updateProfile(user, { displayName: name }).catch(() => undefined);
    return user;
  }, name);
}

export async function sendPasswordReset(email: string) {
  await api.post("auth/password/forgot", { json: { email } });
  try {
    await sendPasswordResetEmail(firebaseAuth(), email);
  } catch (e) {
    if (!(e instanceof FirebaseError && e.code === "auth/user-not-found")) throw e;
  }
}
