// Translation files shared with the web app: i18n/<namespace>/<locale>.json at the repo
// root (imported into Tolgee). The app only bundles the namespaces it uses; the site
// pages ("site", "legal") stay out of the app bundle.
import type { TolgeeStaticData } from "@tolgee/react";
import appEn from "../../../i18n/app/en.json";
import appPtBR from "../../../i18n/app/pt-BR.json";
import authEn from "../../../i18n/auth/en.json";
import authPtBR from "../../../i18n/auth/pt-BR.json";
import commonEn from "../../../i18n/common/en.json";
import commonPtBR from "../../../i18n/common/pt-BR.json";
import errorsEn from "../../../i18n/errors/en.json";
import errorsPtBR from "../../../i18n/errors/pt-BR.json";

export const NAMESPACES = ["common", "auth", "app", "errors"] as const;

const NS_MESSAGES = {
  "pt-BR": { common: commonPtBR, auth: authPtBR, app: appPtBR, errors: errorsPtBR },
  en: { common: commonEn, auth: authEn, app: appEn, errors: errorsEn },
} as const;

/** Tolgee static data: { "pt-BR:common": {...}, "en:app": {...}, ... }. */
export const TOLGEE_STATIC_DATA = Object.fromEntries(
  (Object.keys(NS_MESSAGES) as (keyof typeof NS_MESSAGES)[]).flatMap((l) =>
    NAMESPACES.map((ns) => [`${l}:${ns}`, NS_MESSAGES[l][ns]]),
  ),
) as TolgeeStaticData;

/** Base language, all bundled namespaces merged (label helpers). */
export const PT_BR = { ...commonPtBR, ...authPtBR, ...appPtBR, ...errorsPtBR };
