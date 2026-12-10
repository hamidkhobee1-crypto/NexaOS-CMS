import test from "node:test";
import assert from "node:assert/strict";
import { clearCartCookie, createCartCookie, readSignedCart, CART_COOKIE, type SignedCart } from "../packages/platform/src/commerce/cart.ts";

const secret = "test-secret-that-is-long-enough-for-hmac-context-separation";

test("cart cookie is signed and scoped to its site", async () => {
  const cart: SignedCart = { version: 1, siteId: "site-a", expiresAt: Date.now() + 1000, items: [{ productId: crypto.randomUUID(), quantity: 2 }] };
  const cookie = await createCartCookie(cart, secret);
  const token = cookie.split(";", 1)[0];
  const request = new Request("https://shop.example.com/cart", { headers: { Cookie: token } });
  const read = await readSignedCart(request, "site-a", secret);
  assert.equal(read?.items[0].quantity, 2);
  assert.equal(await readSignedCart(request, "site-b", secret), null);
});

test("tampered cart cookie is rejected", async () => {
  const cart: SignedCart = { version: 1, siteId: "site-a", expiresAt: Date.now() + 1000, items: [{ productId: crypto.randomUUID(), quantity: 1 }] };
  const cookie = await createCartCookie(cart, secret);
  const token = cookie.split(";", 1)[0];
  const [name, value] = token.split("=");
  const separator = value.lastIndexOf(".");
  const signature = value.slice(separator + 1);
  const changedSignature = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;
  const tampered = `${name}=${value.slice(0, separator + 1)}${changedSignature}`;
  const request = new Request("https://shop.example.com/cart", { headers: { Cookie: tampered } });
  assert.equal(await readSignedCart(request, "site-a", secret), null);
});

test("cart cookie clearing uses secure host-only attributes", () => {
  const value = clearCartCookie();
  assert.ok(value.startsWith(`${CART_COOKIE}=`));
  assert.match(value, /Secure/);
  assert.match(value, /HttpOnly/);
  assert.match(value, /SameSite=Lax/);
  assert.match(value, /Max-Age=0/);
});
