import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, hmacDigest, constantTimeStringEqual } from "../packages/security/src/crypto.ts";
import { PRODUCT_IDENTITY, assertProductIdentity } from "../packages/core/src/identity.ts";
import { secureCookie, SESSION_COOKIE, CSRF_COOKIE, readCookie, assertSameOrigin } from "../packages/security/src/http.ts";
import { requireMinimumRole } from "../packages/security/src/authorization.ts";
import type { AuthenticatedSession } from "../packages/security/src/session.ts";

test("product identity is fixed to NexaOS and Dr.Hamid", () => {
  assertProductIdentity();
  assert.equal(PRODUCT_IDENTITY.productId, "nexaos");
  assert.equal(PRODUCT_IDENTITY.creator, "Dr.Hamid");
});

test("password hashing uses PBKDF2 with 600000 iterations", async () => {
  const encoded = await hashPassword("correct horse battery staple 2026");
  assert.match(encoded, /^pbkdf2-sha256\$600000\$/);
  assert.equal(await verifyPassword("correct horse battery staple 2026", encoded), true);
  assert.equal(await verifyPassword("incorrect password", encoded), false);
});

test("password policy rejects short and oversized passwords", async () => {
  await assert.rejects(() => hashPassword("short"));
  await assert.rejects(() => hashPassword("x".repeat(257)));
});

test("HMAC digests are stable and context-separated", async () => {
  const digest = await hmacDigest("x".repeat(40), "session:token");
  assert.equal(digest, await hmacDigest("x".repeat(40), "session:token"));
  assert.notEqual(digest, await hmacDigest("x".repeat(40), "csrf:token"));
  assert.equal(constantTimeStringEqual(digest, digest), true);
  assert.equal(constantTimeStringEqual(digest, `${digest}x`), false);
});

test("session cookies have host-only, secure and HttpOnly settings", () => {
  const sessionCookie = secureCookie(SESSION_COOKIE, "opaque", 3600);
  const csrfCookie = secureCookie(CSRF_COOKIE, "csrf", 3600);
  assert.match(sessionCookie, /Path=\//);
  assert.match(sessionCookie, /Secure/);
  assert.match(sessionCookie, /HttpOnly/);
  assert.match(sessionCookie, /SameSite=Lax/);
  assert.doesNotMatch(csrfCookie, /HttpOnly/);
  assert.match(csrfCookie, /Secure/);
});

test("cookie parser handles malformed encoding without throwing", () => {
  const request = new Request("https://example.com", { headers: { Cookie: "__Host-nexa_session=%ZZ" } });
  assert.equal(readCookie(request, SESSION_COOKIE), null);
});

test("state-changing requests must have an exact same-origin header", () => {
  const allowed = new Request("https://example.com/action", { method: "POST", headers: { Origin: "https://example.com" } });
  assert.doesNotThrow(() => assertSameOrigin(allowed));
  const denied = new Request("https://example.com/action", { method: "POST", headers: { Origin: "https://attacker.example" } });
  assert.throws(() => assertSameOrigin(denied), (error: unknown) => error instanceof Response && error.status === 403);
});

test("role policy denies privilege escalation", () => {
  const viewer = {
    sessionId: "s", userId: "u", email: "user@example.com", displayName: "User",
    siteId: "site", siteName: "Site", role: "viewer", csrfHash: "hash",
  } satisfies AuthenticatedSession;
  assert.throws(() => requireMinimumRole(viewer, "editor"), (error: unknown) => error instanceof Response && error.status === 403);
  assert.doesNotThrow(() => requireMinimumRole({ ...viewer, role: "owner" }, "administrator"));
});
