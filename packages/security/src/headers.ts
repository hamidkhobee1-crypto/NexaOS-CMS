const BASE_SECURITY_HEADERS = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "style-src 'self'",
  "script-src 'none'",
  "connect-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

// The first-party tools module ships client-side code for /tools pages only.
// Blob URLs power image previews/downloads; hydration requires inline scripts.
// Every other route keeps the default zero-JavaScript policy.
const TOOL_PAGE_HEADERS = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "connect-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

export function isToolPagePath(pathname: string | undefined): boolean {
  if (!pathname) return false;
  return pathname === "/tools" || pathname.startsWith("/tools/");
}

// FreeKit public hub pages (home, tools, categories, guides, about, contact) ship
// interactive client UI — instant search, theme and language switching. They share
// the same CSP variant as the first-party tool pages. Every CMS route (admin,
// login, setup, shop, public pages, APIs) keeps the default zero-JavaScript policy.
export function isFreeKitInteractivePath(pathname: string | undefined): boolean {
  if (!pathname) return false;
  if (isToolPagePath(pathname)) return true;
  if (pathname === "/") return true;
  return (
    pathname === "/about" ||
    pathname === "/contact" ||
    pathname === "/guides" ||
    pathname.startsWith("/guides/") ||
    pathname.startsWith("/categories/")
  );
}

export function selectContentSecurityPolicy(pathname: string | undefined): string {
  return isFreeKitInteractivePath(pathname) ? TOOL_PAGE_HEADERS : BASE_SECURITY_HEADERS;
}

export function applySecurityHeaders(response: Response, pathname?: string): Response {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set("X-Permitted-Cross-Domain-Policies", "none");
  headers.set("Origin-Agent-Cluster", "?1");
  headers.set("Content-Security-Policy", selectContentSecurityPolicy(pathname));
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
