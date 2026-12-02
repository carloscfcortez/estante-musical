// Labels for values stored in English (roles, categories, instruments).
import type { useTranslate } from "@tolgee/react";
import ptBR from "../../../i18n/pt-BR.json";

export type TFn = ReturnType<typeof useTranslate>["t"];

const KNOWN_INSTRUMENTS = new Set(Object.keys(ptBR.instrument));

/** "violin:2" -> "Violino". Unknown values are shown as they are. */
export function instrumentLabel(t: TFn, key: string | null | undefined) {
  if (!key) return null;
  const k = key.split(":")[0];
  return KNOWN_INSTRUMENTS.has(k) ? t(`instrument.${k}`) : key;
}
/** Label of a score's instrument: the detected key (translated) plus the part, falling back to the stored text. */
export function scoreInstrumentLabel(t: TFn, s: { instrument: string | null; instrument_key?: string | null; part?: string | null }) {
  const label = instrumentLabel(t, s.instrument_key ?? s.instrument);
  return label ? [label, s.instrument_key ? s.part : null].filter(Boolean).join(" ") : null;
}
export const roleLabel = (t: TFn, role: string) => t(`role.${role}`, role);
export const roleDescription = (t: TFn, role: string) => t(`role.description.${role}`, "");
export const categoryLabel = (t: TFn, c: string) => t(`category.${c}`, c);
