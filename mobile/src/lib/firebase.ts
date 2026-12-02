import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApps, initializeApp } from "firebase/app";
// Metro picks Firebase Auth's React Native build; tsconfig "paths" points the typings at it too.
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from "firebase/auth";

// Firebase Authentication (JS SDK). The session is kept on the device (AsyncStorage) and the
// SDK refreshes the ID token by itself; the API receives that ID token as a Bearer token.
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
export const firebaseConfigured = !!(config.apiKey && config.projectId);
if (!firebaseConfigured) console.warn("[auth] EXPO_PUBLIC_FIREBASE_* is not set: sign-in will not work");

let auth: Auth | null = null;
export function firebaseAuth(): Auth {
  if (auth) return auth;
  const app = getApps()[0] ?? initializeApp({ ...config, apiKey: config.apiKey ?? "missing" });
  try {
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    auth = getAuth(app); // already initialized (fast refresh) or a platform without the RN build (web)
  }
  return auth;
}

/** Current Firebase ID token (refreshed by the SDK when it is about to expire). */
export async function freshIdToken() {
  return (await firebaseAuth().currentUser?.getIdToken()) ?? null;
}
