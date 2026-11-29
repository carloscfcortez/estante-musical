import { cookies, headers } from "next/headers";
import { fromAcceptLanguage, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { translate, type Params } from "./messages";

/** Locale for server components: the language cookie, else the browser's Accept-Language. */
export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(c) ? c : fromAcceptLanguage((await headers()).get("accept-language"));
}

export async function getServerT() {
  const locale = await getLocale();
  return (key: string, params?: Params) => translate(locale, key, params);
}
