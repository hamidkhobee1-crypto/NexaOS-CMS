import test from "node:test";
import assert from "node:assert/strict";
import { clearOrderAccessCookie, createOrderAccessCookie, ORDER_ACCESS_COOKIE, verifyOrderAccess } from "../packages/platform/src/commerce/order-access.ts";

const secret = "order-test-secret-with-at-least-thirty-two-characters";
const orderId = "2c8c3e2a-8c10-4b37-8a2c-3a2b8b8e9012";

test("order access is bound to the order id and kept in an HttpOnly host-only cookie", async () => {
  const issued = await createOrderAccessCookie(orderId, secret);
  assert.match(issued.cookie, new RegExp(`^${ORDER_ACCESS_COOKIE}=`));
  assert.match(issued.cookie, /Secure/);
  assert.match(issued.cookie, /HttpOnly/);
  assert.match(issued.cookie, /SameSite=Lax/);
  const value = issued.cookie.split(";", 1)[0];
  const request = new Request("https://shop.example.com/order/2c8c3e2a-8c10-4b37-8a2c-3a2b8b8e9012", { headers: { Cookie: value } });
  assert.equal(await verifyOrderAccess(request, orderId, issued.tokenHash, secret), true);
  assert.equal(await verifyOrderAccess(request, "2c8c3e2a-8c10-4b37-8a2c-3a2b8b8e9013", issued.tokenHash, secret), false);
});

test("order access cannot be forged or moved to another site cookie", async () => {
  const issued = await createOrderAccessCookie(orderId, secret);
  const [name, encoded] = issued.cookie.split(";", 1)[0].split("=");
  const decoded = decodeURIComponent(encoded);
  const separator = decoded.indexOf(".");
  const token = decoded.slice(separator + 1);
  const first = token[0] === "A" ? "B" : "A";
  const forged = `${name}=${encodeURIComponent(`${orderId}.${first}${token.slice(1)}`)}`;
  const request = new Request("https://shop.example.com/order", { headers: { Cookie: forged } });
  assert.equal(await verifyOrderAccess(request, orderId, issued.tokenHash, secret), false);
});

test("order access cookie can be revoked", () => {
  const cookie = clearOrderAccessCookie();
  assert.match(cookie, /Max-Age=0/);
  assert.match(cookie, /HttpOnly/);
});
