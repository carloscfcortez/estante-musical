import { useTranslate } from "@tolgee/react";
import { type ComponentRef, useRef, useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import { LOCALES, setLocale, useLocale, type Locale } from "@/i18n";
import { C } from "@/lib/ui";

// Flag images (PNG, not emoji: emoji flags don't render on every device).
const FLAGS: Record<Locale, number> = {
  "pt-BR": require("../../assets/flags/br.png"),
  en: require("../../assets/flags/us.png"),
};

const Flag = ({ locale }: { locale: Locale }) => (
  <Image source={FLAGS[locale]} style={{ width: 22, height: 16, borderRadius: 2, borderWidth: 0.5, borderColor: "rgba(0,0,0,0.15)" }} accessibilityIgnoresInvertColors />
);

// Language dropdown: shows the current language with its flag; tapping opens the list.
// The choice is saved on the device.
export default function LanguagePicker() {
  const { t } = useTranslate();
  const locale = useLocale();
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; width: number } | null>(null);

  const open = () => trigger.current?.measureInWindow((x, y, width, height) => setMenu({ x, y: y + height + 4, width }));
  const choose = async (l: Locale) => { setMenu(null); if (l !== locale) await setLocale(l); };

  return (
    <>
      <Pressable ref={trigger} onPress={open} accessibilityRole="button" accessibilityLabel={t("language.label")}
        accessibilityState={{ expanded: !!menu }}
        style={({ pressed }) => [{
          flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", backgroundColor: "#fff",
          borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12,
        }, pressed && { opacity: 0.7 }]}>
        <Flag locale={locale} />
        <Text style={{ color: C.text, fontSize: 15 }}>{t(`language.${locale}`)}</Text>
        <Text style={{ color: C.muted, fontSize: 12 }}>{menu ? "▲" : "▼"}</Text>
      </Pressable>
      <Modal visible={!!menu} transparent animationType="fade" onRequestClose={() => setMenu(null)}>
        <Pressable style={{ flex: 1 }} onPress={() => setMenu(null)} accessibilityLabel={t("common.close")}>
          {menu && (
            <View style={{
              position: "absolute", left: menu.x, top: menu.y, minWidth: Math.max(menu.width, 180), backgroundColor: "#fff",
              borderRadius: 12, borderWidth: 1, borderColor: C.border, paddingVertical: 4,
              shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6,
            }}>
              {LOCALES.map((l) => {
                const on = l === locale;
                return (
                  <Pressable key={l} onPress={() => choose(l)} accessibilityRole="menuitem" accessibilityState={{ selected: on }}
                    style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 14 }, pressed && { backgroundColor: C.bg }]}>
                    <Flag locale={l} />
                    <Text style={{ flex: 1, fontSize: 15, color: on ? C.primary : C.text, fontWeight: on ? "600" : "400" }}>{t(`language.${l}`)}</Text>
                    {on ? <Text style={{ color: C.primary }}>✓</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </Pressable>
      </Modal>
    </>
  );
}
