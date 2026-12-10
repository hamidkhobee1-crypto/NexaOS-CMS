import { randomToken, constantTimeStringEqual, hmacDigest } from "../../../security/src/crypto.ts";
import { readCookie } from "../../../security/src/http.ts";

export const ORDER_ACCESS_COOKIE = "__Host-nexa_order_access";
export const ORDER_ACCESS_TTL_SECONDS = 60 * 60 * 24 * 7;

export async function createOrderAccessCookie(orderId: string, secret: string): Promise<{ cookie: string; tokenHash: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) throw new Error("Order identifier is invalid.");
  const token = randomToken(32);
  const tokenHash = await hmacDigest(secret, `order-access:${token}`);
  const value = `${orderId}.${token}`;
  const cookie = `${ORDER_ACCESS_COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${ORDER_ACCESS_TTL_SECONDS}; Secure; HttpOnly; SameSite=Lax`;
  return { cookie, tokenHash };
}

export async function verifyOrderAccess(request: Request, orderId: string, expectedHash: string, secret: string): Promise<boolean> {
  const value = readCookie(request, ORDER_ACCESS_COOKIE);
  if (!value || value.length > 160) return false;
  const separator = value.indexOf(".");
  if (separator < 1 || value.slice(0, separator) !== orderId) return false;
  const token = value.slice(separator + 1);
  if (!/^[A-Za-z0-9_-]{32,80}$/.test(token)) return false;
  const candidate = await hmacDigest(secret, `order-access:${token}`);
  return constantTimeStringEqual(candidate, expectedHash);
}

export function clearOrderAccessCookie(): string {
  return `${ORDER_ACCESS_COOKIE}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax`;
}
