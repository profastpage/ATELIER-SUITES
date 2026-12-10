import { NextResponse, type NextRequest } from "next/server";

/**
 * Permite compartir enlaces con idioma: /suites?lang=en
 * Fija la cookie y redirige a la misma URL sin el parámetro.
 */
export function middleware(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get("lang");
  if (lang !== "es" && lang !== "en") return NextResponse.next();

  const url = req.nextUrl.clone();
  url.searchParams.delete("lang");
  const res = NextResponse.redirect(url);
  res.cookies.set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg|sw.js|manifest.webmanifest|manifest.json).*)"],
};
