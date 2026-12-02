import { NextResponse, type NextRequest } from "next/server";

// "?lang=en" / "?lang=pt-BR" on public pages renders that language for visitors who have not
// picked one yet (search engines, shared links). A language chosen in the switcher (cookie) wins,
// so switching on a "?lang=" URL still works.
// Kept free of i18n imports so the translation JSON is not bundled into middleware.
const COOKIE = "NEXT_LOCALE";
const LANGS = new Set(["pt-BR", "en"]);

export function middleware(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get("lang");
  if (!lang || !LANGS.has(lang) || req.cookies.has(COOKIE)) return NextResponse.next();
  const headers = new Headers(req.headers);
  const cookie = headers.get("cookie");
  headers.set("cookie", cookie ? `${cookie}; ${COOKIE}=${lang}` : `${COOKIE}=${lang}`);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/", "/about", "/contact", "/pricing", "/donate", "/terms", "/privacy", "/login", "/signup"] };
