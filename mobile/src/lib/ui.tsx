import { Image, Pressable, StyleSheet, Text, TextInput, type TextInputProps, View } from "react-native";

export const C = { primary: "#4f46e5", bg: "#f8fafc", border: "#e2e8f0", text: "#0f172a", muted: "#64748b", ok: "#047857", okBg: "#d1fae5" };

export function Button({ title, onPress, variant = "primary", disabled }: { title: string; onPress: () => void; variant?: "primary" | "ghost"; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.btn, variant === "ghost" ? s.ghost : s.primary, (pressed || disabled) && { opacity: 0.6 }]}>
      <Text style={[s.btnText, variant === "ghost" && { color: C.text }]}>{title}</Text>
    </Pressable>
  );
}

export const Input = (p: TextInputProps) => <TextInput placeholderTextColor={C.muted} {...p} style={[s.input, p.style]} />;
export const Card = ({ children }: { children: React.ReactNode }) => <View style={s.card}>{children}</View>;

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  pad: { padding: 16, gap: 12 },
  h1: { fontSize: 22, fontWeight: "700", color: C.text },
  h2: { fontSize: 16, fontWeight: "600", color: C.text },
  muted: { fontSize: 13, color: C.muted },
  error: { color: "#dc2626", fontSize: 13 },
  btn: { borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center" },
  primary: { backgroundColor: C.primary },
  ghost: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.border },
  btnText: { color: "#fff", fontWeight: "600" },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.text },
  card: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 14, gap: 10 },
  badge: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: "hidden" },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: "#fff" },
});

// Botão "Entrar com Google" no padrão de marca do Google (fundo branco, borda #747775, logo "G").
export function GoogleButton({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [{
        height: 44, borderRadius: 22, borderWidth: 1, borderColor: "#747775", backgroundColor: pressed ? "#F8F9FA" : "#fff",
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 16,
      }, disabled && { opacity: 0.6 }]}
    >
      <Image source={require("../../assets/google-g.png")} style={{ width: 20, height: 20 }} />
      <Text style={{ color: "#1F1F1F", fontSize: 15, fontWeight: "500" }}>{title}</Text>
    </Pressable>
  );
}

// Estrela de favorito (★ / ☆ são caracteres de texto comuns, não emoji).
export function FavoriteStar({ on, onPress, label, disabled }: { on: boolean; onPress: () => void; label: string; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={10} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }}>
      <Text style={{ fontSize: 22, color: on ? "#f59e0b" : "#94a3b8" }}>{on ? "★" : "☆"}</Text>
    </Pressable>
  );
}
