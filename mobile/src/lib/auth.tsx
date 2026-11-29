import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import { setToken as setApiToken } from "./api";

const KEY = "api_token";
const store = {
  get: () => (Platform.OS === "web" ? Promise.resolve(localStorage.getItem(KEY)) : SecureStore.getItemAsync(KEY)),
  set: (v: string) => (Platform.OS === "web" ? Promise.resolve(localStorage.setItem(KEY, v)) : SecureStore.setItemAsync(KEY, v)),
  del: () => (Platform.OS === "web" ? Promise.resolve(localStorage.removeItem(KEY)) : SecureStore.deleteItemAsync(KEY)),
};

type Auth = { token: string | null; ready: boolean; signIn: (t: string) => Promise<void>; signOut: () => Promise<void> };
const Ctx = createContext<Auth>(null as unknown as Auth);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    store.get().then((t) => { setApiToken(t); setToken(t); setReady(true); });
  }, []);

  const signIn = useCallback(async (t: string) => { await store.set(t); setApiToken(t); setToken(t); }, []);
  const signOut = useCallback(async () => { await store.del(); setApiToken(null); setToken(null); }, []);

  return <Ctx.Provider value={{ token, ready, signIn, signOut }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
