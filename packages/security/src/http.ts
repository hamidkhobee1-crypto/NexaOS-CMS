export const SESSION_COOKIE = "__Host-nexa_session";
export const CSRF_COOKIE = "__Host-nexa_csrf";

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (key !== name) continue;
    try {
      return decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

export function secureCookie(name: string, value: string, maxAge: number): string {
  const attributes = [`Path=/`, `Max-Age=${maxAge}`, "Secure", "SameSite=Lax"];
  if (name === SESSION_COOKIE) attributes.push("HttpOnly");
  return `${name}=${encodeURIComponent(value)}; ${attributes.join("; ")}`;
}

export function clearCookie(name: string): string {
  return `${name}=; Path=/; Max-Age=0; Secure; SameSite=Lax${name === SESSION_COOKIE ? "; HttpOnly" : ""}`;
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("Origin");
  if (!origin || origin !== new URL(request.url).origin) {
    throw new Response("Cross-origin request rejected.", { status: 403 });
  }
}

