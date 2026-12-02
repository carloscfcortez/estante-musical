import type { App } from "firebase-admin/app";

// One Firebase Admin app for the whole server: Storage (lib/storage.ts) and Authentication (lib/auth.ts).
// Credentials: FIREBASE_SERVICE_ACCOUNT (JSON on one line) or GOOGLE_APPLICATION_CREDENTIALS.
export const firebaseAdminConfigured = () =>
  !!(process.env.FIREBASE_SERVICE_ACCOUNT || process.env.GOOGLE_APPLICATION_CREDENTIALS);

export async function firebaseAdmin(): Promise<App> {
  const { getApps, initializeApp, cert, applicationDefault } = await import("firebase-admin/app");
  return (
    getApps()[0] ??
    initializeApp({
      credential: process.env.FIREBASE_SERVICE_ACCOUNT
        ? cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))
        : applicationDefault(),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || undefined,
    })
  );
}

export async function firebaseAuth() {
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth(await firebaseAdmin());
}
