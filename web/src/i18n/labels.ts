// Labels for values stored in English (roles, categories, instruments, sources).
import type { useTranslate } from "@tolgee/react";
import { MESSAGES } from "./config";

const KNOWN_INSTRUMENTS = new Set(Object.keys(MESSAGES["pt-BR"].instrument));

export type TFn = ReturnType<typeof useTranslate>["t"];

/** "violin:2" -> "Violino" (the part number is shown separately). Unknown values are shown as they are. */
export function instrumentLabel(t: TFn, key: string | null | undefined) {
  if (!key) return null;
  const k = key.split(":")[0];
  return KNOWN_INSTRUMENTS.has(k) ? t(`instrument.${k}`) : key;
}
export const roleLabel = (t: TFn, role: string) => t(`role.${role}`, role);
export const roleDescription = (t: TFn, role: string) => t(`role.description.${role}`, "");
export const categoryLabel = (t: TFn, c: string) => t(`category.${c}`, c);
