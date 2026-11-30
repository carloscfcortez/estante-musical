import { Platform } from "react-native";

// No emulador Android, "localhost" é o próprio emulador; o Mac fica em 10.0.2.2.
const rawUrl = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const API_URL = Platform.OS === "android" ? rawUrl.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/, "//10.0.2.2") : rawUrl;
export const DEV_LOGIN = process.env.EXPO_PUBLIC_DEV_LOGIN === "true";
export const GOOGLE = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
};
// Public web address used in invite links (same server as the API unless set).
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? rawUrl).replace(/\/$/, "");
