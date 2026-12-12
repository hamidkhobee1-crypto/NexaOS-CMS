import test from "node:test";
import assert from "node:assert/strict";
import {
  PqcProviderRegistry,
  type PqcProvider,
} from "../packages/security/src/pqc.ts";
import {
  createCloudflareMlDsaVerifyProvider,
  type CloudflareModernSubtleCrypto,
} from "../packages/security/src/pqc-cloudflare.ts";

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

test("supports verification-only providers without overstating signing capability", () => {
  const registry = new PqcProviderRegistry();
  registry.register(mockProvider({
    algorithms: ["ML-DSA-65"],
    encapsulate: undefined,
    decapsulate: undefined,
    sign: undefined,
  }));
  assert.equal(registry.hasProviderFor("ML-DSA-65", "verify"), true);
  assert.equal(registry.hasProviderFor("ML-DSA-65", "sign"), false);
  assert.throws(() => registry.getProviderFor("ML-DSA-65", "sign"), /No registered provider supports sign/);
  assert.deepEqual(registry.listCapabilities(), [
    { algorithm: "ML-DSA-65", providerId: "test.provider", operations: ["verify"] },
  ]);
});

test("rejects providers with no operation for a declared algorithm", () => {
  const registry = new PqcProviderRegistry();
  assert.throws(() => registry.register(mockProvider({
    algorithms: ["ML-DSA-65"],
    encapsulate: undefined,
    decapsulate: undefined,
    sign: undefined,
    verify: undefined,
  })), /no supported operation/);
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

test("provider capability lookup fails closed for unavailable algorithms", () => {
  const registry = new PqcProviderRegistry();
  registry.register(mockProvider({ algorithms: ["ML-KEM-768"] }));
  assert.throws(() => registry.getProviderFor("ML-DSA-65"), /No registered provider/);
});

function publicJwk(algorithm: string): Uint8Array {
  const publicKeyLength = algorithm === "ML-DSA-65" ? 1952 : 2592;
  const binary = "\0".repeat(publicKeyLength);
  const pub = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return new TextEncoder().encode(JSON.stringify({ kty: "AKP", alg: algorithm, pub }));
}

function signatureBytes(algorithm: string): Uint8Array {
  return new Uint8Array(algorithm === "ML-DSA-65" ? 3309 : 4627);
}

test("Cloudflare ML-DSA provider imports a public JWK and delegates verification", async () => {
  let importedAlgorithm = "";
  let verifiedAlgorithm = "";
  const subtle: CloudflareModernSubtleCrypto = {
    async importKey(format, jwk, algorithm, extractable, usages) {
      assert.equal(format, "jwk");
      assert.equal(jwk.kty, "AKP");
      assert.equal(extractable, false);
      assert.deepEqual(usages, ["verify"]);
      importedAlgorithm = String(algorithm);
      return { type: "public" } as CryptoKey;
    },
    async verify(algorithm, _key, signature, data) {
      verifiedAlgorithm = String(algorithm);
      assert.equal(new Uint8Array(signature as ArrayBuffer).byteLength, 3309);
      assert.deepEqual(Array.from(new Uint8Array(data as ArrayBuffer)), [1, 2, 3]);
      return true;
    },
  };
  const provider = createCloudflareMlDsaVerifyProvider(subtle);
  assert.equal(provider.sign, undefined);
  assert.equal(await provider.verify!("ML-DSA-65", publicJwk("ML-DSA-65"), new Uint8Array([1, 2, 3]), signatureBytes("ML-DSA-65")), true);
  assert.equal(importedAlgorithm, "ML-DSA-65");
  assert.equal(verifiedAlgorithm, "ML-DSA-65");
});

test("Cloudflare ML-DSA provider rejects private or mismatched JWKs", async () => {
  const subtle: CloudflareModernSubtleCrypto = {
    async importKey() { throw new Error("must not import invalid key"); },
    async verify() { return false; },
  };
  const provider = createCloudflareMlDsaVerifyProvider(subtle);
  const privateJwk = new TextEncoder().encode(JSON.stringify({ kty: "AKP", alg: "ML-DSA-65", pub: "public-material", priv: "" }));
  await assert.rejects(
    provider.verify!("ML-DSA-65", privateJwk, new Uint8Array([1]), signatureBytes("ML-DSA-65")),
    /public JWK type, algorithm, or key material/,
  );
  await assert.rejects(
    provider.verify!("ML-DSA-65", publicJwk("ML-DSA-87"), new Uint8Array([1]), signatureBytes("ML-DSA-65")),
    /public JWK type, algorithm, or key material/,
  );
});


test("Cloudflare ML-DSA provider rejects missing or mismatched AKP public parameters", async () => {
  const subtle: CloudflareModernSubtleCrypto = {
    async importKey() { throw new Error("must not import invalid key"); },
    async verify() { return false; },
  };
  const provider = createCloudflareMlDsaVerifyProvider(subtle);
  const validPub = JSON.parse(new TextDecoder().decode(publicJwk("ML-DSA-65"))).pub as string;
  const invalidJwks = [
    { kty: "AKP", pub: validPub },
    { kty: "AKP", alg: "ML-DSA-87", pub: validPub },
    { kty: "AKP", alg: "ML-DSA-65" },
  ];
  for (const jwk of invalidJwks) {
    await assert.rejects(
      provider.verify!("ML-DSA-65", new TextEncoder().encode(JSON.stringify(jwk)), new Uint8Array([1]), signatureBytes("ML-DSA-65")),
      /public JWK type, algorithm, or key material/,
    );
  }
});

test("Cloudflare ML-DSA provider reports unsupported runtime import clearly", async () => {
  const subtle: CloudflareModernSubtleCrypto = {
    async importKey() { throw new Error("NotSupportedError"); },
    async verify() { return false; },
  };
  const provider = createCloudflareMlDsaVerifyProvider(subtle);
  await assert.rejects(
    provider.verify!("ML-DSA-65", publicJwk("ML-DSA-65"), new Uint8Array([1]), signatureBytes("ML-DSA-65")),
    /check runtime support and compatibility flags/,
  );
});

test("Cloudflare ML-DSA provider preserves a false verification result", async () => {
  const subtle: CloudflareModernSubtleCrypto = {
    async importKey() { return { type: "public" } as CryptoKey; },
    async verify() { return false; },
  };
  const provider = createCloudflareMlDsaVerifyProvider(subtle);
  assert.equal(await provider.verify!("ML-DSA-65", publicJwk("ML-DSA-65"), new Uint8Array([1]), signatureBytes("ML-DSA-65")), false);
});

test("Cloudflare ML-DSA provider rejects oversized inputs before Web Crypto calls", async () => {
  let imported = false;
  const subtle: CloudflareModernSubtleCrypto = {
    async importKey() { imported = true; return { type: "public" } as CryptoKey; },
    async verify() { return true; },
  };
  const provider = createCloudflareMlDsaVerifyProvider(subtle);
  await assert.rejects(
    provider.verify!("ML-DSA-65", publicJwk("ML-DSA-65"), new Uint8Array(1024 * 1024 + 1), new Uint8Array([1])),
    /message exceeds/,
  );
  await assert.rejects(
    provider.verify!("ML-DSA-65", publicJwk("ML-DSA-65"), new Uint8Array([1]), new Uint8Array(16 * 1024 + 1)),
    /invalid length for the selected algorithm/,
  );
  assert.equal(imported, false);
});
