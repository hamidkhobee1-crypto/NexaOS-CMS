import { constantTimeStringEqual, hmacDigest } from "../../../security/src/crypto.ts";
import { readCookie } from "../../../security/src/http.ts";

export const CART_COOKIE = "__Host-nexa_cart";
export const CART_TTL_SECONDS = 60 * 60 * 24 * 7;
export const MAX_CART_LINES = 20;
export const MAX_CART_QUANTITY = 99;
export interface CartItem { productId: string; quantity: number; }
export interface SignedCart { version: 1; siteId: string; expiresAt: number; items: CartItem[]; }

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64Url(value: string): string | null {
  if (!/^[A-Za-z0-9_-]{1,6000}$/.test(value)) return null;
  try {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch { return null; }
}
function validateCart(value: unknown, siteId: string): SignedCart | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const cart = value as Record<string, unknown>;
  if (cart.version !== 1 || cart.siteId !== siteId || !Number.isSafeInteger(cart.expiresAt) || Number(cart.expiresAt) < Date.now() || !Array.isArray(cart.items) || cart.items.length > MAX_CART_LINES) return null;
  const seen = new Set<string>();
  const items: CartItem[] = [];
  for (const item of cart.items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const row = item as Record<string, unknown>;
    const productId = typeof row.productId === "string" ? row.productId : "";
    const quantity = Number(row.quantity);
    if (!/^[0-9a-f-]{36}$/i.test(productId) || seen.has(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_QUANTITY) return null;
    seen.add(productId); items.push({ productId, quantity });
  }
  return { version: 1, siteId, expiresAt: Number(cart.expiresAt), items };
}

export async function readSignedCart(request: Request, siteId: string, secret: string): Promise<SignedCart | null> {
  const token = readCookie(request, CART_COOKIE);
  if (!token) return { version: 1, siteId, expiresAt: Date.now() + CART_TTL_SECONDS * 1000, items: [] };
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const json = fromBase64Url(parts[0]);
  if (!json) return null;
  const expected = await hmacDigest(secret, `cart:${parts[0]}`);
  if (!constantTimeStringEqual(expected, parts[1])) return null;
  try { return validateCart(JSON.parse(json), siteId); } catch { return null; }
}

export async function createCartCookie(cart: SignedCart, secret: string): Promise<string> {
  const normalized: SignedCart = { ...cart, expiresAt: Date.now() + CART_TTL_SECONDS * 1000, items: cart.items.slice(0, MAX_CART_LINES) };
  const payload = toBase64Url(JSON.stringify(normalized));
  const signature = await hmacDigest(secret, `cart:${payload}`);
  return `${CART_COOKIE}=${payload}.${signature}; Path=/; Max-Age=${CART_TTL_SECONDS}; Secure; HttpOnly; SameSite=Lax`;
}
export function clearCartCookie(): string { return `${CART_COOKIE}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax`; }
export function cartFingerprint(items: CartItem[]): string {
  return [...items].sort((a, b) => a.productId.localeCompare(b.productId)).map((item) => `${item.productId}:${item.quantity}`).join("|");
}
