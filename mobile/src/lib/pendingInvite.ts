import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { SITE_URL } from "./config";

// Invite links: <site>/join/<code> (web) and partituras://join/<code> (app).
// A code opened before login is kept here and used right after login or signup.
const KEY = "pending_invite";

export const inviteUrl = (code: string) => `${SITE_URL}/join/${encodeURIComponent(code)}`;

export const setPendingInvite = (code: string) =>
  Platform.OS === "web" ? Promise.resolve(localStorage.setItem(KEY, code)) : SecureStore.setItemAsync(KEY, code);

export async function takePendingInvite(): Promise<string | null> {
  const v = Platform.OS === "web" ? localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
  if (v) await (Platform.OS === "web" ? Promise.resolve(localStorage.removeItem(KEY)) : SecureStore.deleteItemAsync(KEY));
  return v;
}
