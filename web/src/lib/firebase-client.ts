"use client";
import { FirebaseError, getApps, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword, getAuth, GoogleAuthProvider, inMemoryPersistence, OAuthProvider,
  sendPasswordResetEmail, setPersistence, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile,
  type Auth, type User,
} from "firebase/auth";
import { HTTPError } from "ky";
import { http } from "./http";

// Firebase Authentication in the browser. Firebase only proves who the person is: right after
// signing in we trade the ID token for our own httpOnly session cookie (POST /api/auth/session)
// and drop the Firebase session, so the server cookie is the only session on the web.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
export const firebaseConfigured = !!(config.apiKey && config.authDomain && config.projectId);
/** Sign in with Apple needs extra setup (Apple Developer); hide the button until it is turned on. */
export const appleEnabled = process.env.NEXT_PUBLIC_FIREBASE_APPLE_ENABLED === "true";

let authPromise: Promise<Auth> | null = null;
function auth() {
  if (!firebaseConfigured) throw new FirebaseError("auth/not-configured", "Firebase is not configured");
  authPromise ??= (async () => {
    const a = getAuth(getApps()[0] ?? initializeApp(config));
    await setPersistence(a, inMemoryPersistence);
    return a;
  })();
  return authPromise;
}

async function startSession(user: User, name?: string) {
  const idToken = await user.getIdToken();
  try {
    await http.post("auth/session", { json: { idToken, name, cookie: true } });
  } finally {
    await signOut(await auth());
  }
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(await auth(), provider);
  await startSession(cred.user);
}

export async function signInWithApple() {
  const provider = new OAuthProvider("apple.com");
  provider.addScope("email");
  provider.addScope("name");
  const cred = await signInWithPopup(await auth(), provider);
  await startSession(cred.user);
}

const WRONG_PASSWORD = new Set(["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"]);

export async function signInWithPassword(email: string, password: string) {
  const a = await auth();
  let user: User;
  try {
    user = (await signInWithEmailAndPassword(a, email, password)).user;
  } catch (e) {
    if (!(e instanceof FirebaseError && WRONG_PASSWORD.has(e.code))) throw e;
    // Accounts created before Firebase: the server checks the old password and moves the account.
    const moved = await http.post("auth/password/legacy", { json: { email, password } }).then(() => true, () => false);
    if (!moved) throw e;
    user = (await signInWithEmailAndPassword(a, email, password)).user;
  }
  await startSession(user);
}

export async function signUpWithPassword(name: string, email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(await auth(), email, password);
  await updateProfile(user, { displayName: name }).catch(() => undefined);
  try {
    await startSession(user, name);
  } catch (e) {
    // The e-mail belongs to an older account (see lib/auth.ts): do not leave an orphan Firebase user behind.
    if (e instanceof HTTPError && e.response.status === 409) await user.delete().catch(() => undefined);
    throw e;
  }
}

export async function sendPasswordReset(email: string) {
  await http.post("auth/password/forgot", { json: { email } });
  try {
    await sendPasswordResetEmail(await auth(), email, { url: `${window.location.origin}/login?email=${encodeURIComponent(email)}` });
  } catch (e) {
    // Same answer whether or not the e-mail exists.
    if (!(e instanceof FirebaseError && e.code === "auth/user-not-found")) throw e;
  }
}

export async function signOutSession() {
  await http.delete("auth/session").catch(() => undefined);
}
