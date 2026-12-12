import test from "node:test";
import assert from "node:assert/strict";
import {
  PqcProviderRegistry,
  type PqcProvider,
} from "../packages/security/src/pqc.ts";

function mockProvider(overrides: Partial<PqcProvider> = {}): PqcProvider {
  return {
    id: "test.provider",
    algorithms: ["ML-KEM-768", "ML-DSA-65"],
    encapsulate: async () => ({ ciphertext: new Uint8Array([1]), sharedSecret: new Uint8Array([2]) }),
    decapsulate: async () => new Uint8Array([2]),
    sign: async () => new Uint8Array([3]),
    verify: async () => true,
    ...overrides,
  };
}

test("PQC registry starts empty and reports no unsupported capability", () => {
  const registry = new PqcProviderRegistry();
  assert.deepEqual(registry.listCapabilities(), []);
  assert.equal(registry.hasProviderFor("ML-KEM-768"), false);
  assert.throws(() => registry.getProviderFor("ML-KEM-768"), /No registered provider/);
});

test("registers provider and exposes only its declared algorithms and operations", () => {
  const registry = new PqcProviderRegistry();
  registry.register(mockProvider());
  assert.equal(registry.hasProviderFor("ML-KEM-768"), true);
  assert.equal(registry.getProvider("test.provider").id, "test.provider");
  assert.deepEqual(registry.listCapabilities(), [
    { algorithm: "ML-KEM-768", providerId: "test.provider", operations: ["encapsulate", "decapsulate"] },
    { algorithm: "ML-DSA-65", providerId: "test.provider", operations: ["sign", "verify"] },
  ]);
});

test("rejects duplicate provider identifiers", () => {
  const registry = new PqcProviderRegistry();
  registry.register(mockProvider());
  assert.throws(() => registry.register(mockProvider()), /already registered/);
});

test("rejects invalid provider identifiers and unknown algorithms", () => {
  const registry = new PqcProviderRegistry();
  assert.throws(() => registry.register(mockProvider({ id: "Bad ID" })), /identifier is invalid/);
  assert.throws(() => registry.register(mockProvider({ algorithms: ["RSA-2048" as never] })), /unknown or duplicate/);
});

test("rejects providers that omit required KEM or signature operations", () => {
  const registry = new PqcProviderRegistry();
  assert.throws(
    () => registry.register(mockProvider({ encapsulate: undefined })),
    /missing KEM operations/,
  );
  assert.throws(
    () => registry.register(mockProvider({ verify: undefined })),
    /missing signature operations/,
  );
});

test("provider capability lookup fails closed for unavailable algorithms", () => {
  const registry = new PqcProviderRegistry();
  registry.register(mockProvider({ algorithms: ["ML-KEM-768"] }));
  assert.throws(() => registry.getProviderFor("ML-DSA-65"), /No registered provider/);
});
