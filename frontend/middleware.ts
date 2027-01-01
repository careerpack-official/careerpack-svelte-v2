import { NextResponse, type NextRequest } from "next/server";

const CANONICAL_HOST = "careerpack.org";
const REDIRECT_HOST = "www.careerpack.org";

/**
 * Private/auth/settings/account surfaces that must never be indexed. Most also
 * carry `<meta name="robots" content="noindex, nofollow">`; this list backs
 * that up at the HTTP layer with `X-Robots-Tag` so crawlers that only inspect
 * headers (or see the meta after a streaming boundary) still get the signal.
 */
const NOINDEX_PREFIXES = [
  "/dashboard",
  "/admin",
  "/api",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/oauth",
  "/offline",
] as const;

export function isPrivatePath(pathname: string): boolean {
  return NOINDEX_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const host = (request.headers.get("host") ?? url.host)
    .split(":")[0]
    .toLowerCase();

  // Canonical host: permanent 301 preserving pathname + query string.
  if (host === REDIRECT_HOST) {
    return NextResponse.redirect(
      new URL(`${url.pathname}${url.search}`, `https://${CANONICAL_HOST}`),
      301,
    );
  }

  const response = NextResponse.next();
  if (isPrivatePath(url.pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  // Skip immutable build assets; keep HTML routes, robots.txt, sitemap.xml and
  // other public files so the www→apex redirect covers them too.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
