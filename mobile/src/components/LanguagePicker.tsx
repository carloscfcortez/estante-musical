import { useTranslate } from "@tolgee/react";
import { Pressable, Text, View } from "react-native";
import { LOCALES, setLocale, useLocale } from "@/i18n";
import { C, s } from "@/lib/ui";

// Language chips (Português / English). The choice is saved on the device.
export default function LanguagePicker() {
  const { t } = useTranslate();
  const locale = useLocale();
  return (
    <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <Text style={s.muted}>{t("language.label")}</Text>
      {LOCALES.map((l) => {
        const on = locale === l;
        return (
          <Pressable key={l} onPress={() => setLocale(l)} accessibilityState={{ selected: on }}
            style={[s.chip, { paddingVertical: 4, paddingHorizontal: 10 }, on && { backgroundColor: C.primary, borderColor: C.primary }]}>
            <Text style={{ fontSize: 13, color: on ? "#fff" : C.text }}>{t(`language.${l}`)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
