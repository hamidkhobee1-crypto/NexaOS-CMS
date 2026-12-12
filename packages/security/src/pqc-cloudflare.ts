import type { PqcAlgorithm, PqcProvider } from "./pqc";

/**
 * The narrow Web Crypto surface needed by this adapter. Cloudflare Workers
 * exposes ML-DSA through its opt-in modern-algorithms compatibility flag.
 */
export interface CloudflareModernSubtleCrypto {
  importKey(
    format: "jwk",
    keyData: JsonWebKey,
    algorithm: AlgorithmIdentifier,
    extractable: boolean,
    keyUsages: KeyUsage[],
  ): Promise<CryptoKey>;
  verify(
    algorithm: AlgorithmIdentifier,
    key: CryptoKey,
    signature: BufferSource,
    data: BufferSource,
  ): Promise<boolean>;
}

const ML_DSA_ALGORITHMS = ["ML-DSA-65", "ML-DSA-87"] as const;
const MAX_PUBLIC_JWK_BYTES = 16 * 1024;
const MAX_MESSAGE_BYTES = 1024 * 1024;
const ML_DSA_SIZES: Readonly<Record<"ML-DSA-65" | "ML-DSA-87", { publicKey: number; signature: number }>> = {
  "ML-DSA-65": { publicKey: 1952, signature: 3309 },
  "ML-DSA-87": { publicKey: 2592, signature: 4627 },
};

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function parsePublicJwk(bytes: Uint8Array, algorithm: PqcAlgorithm): JsonWebKey {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PUBLIC_JWK_BYTES) {
    throw new Error("ML-DSA public key size is outside the permitted range.");
  }
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("ML-DSA public key must be a valid UTF-8 JWK.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("ML-DSA public key JWK is invalid.");
  }
  const jwk = value as JsonWebKey & { alg?: string; kty?: string; pub?: string; priv?: string };
  if (
    jwk.kty !== "AKP" ||
    jwk.alg !== algorithm ||
    typeof jwk.pub !== "string" ||
    Object.prototype.hasOwnProperty.call(jwk, "priv")
  ) {
    throw new Error("ML-DSA public JWK type, algorithm, or key material is invalid.");
  }
  if (!/^[A-Za-z0-9_-]+$/.test(jwk.pub) || jwk.pub.length % 4 === 1) {
    throw new Error("ML-DSA public key must use valid base64url encoding.");
  }
  let publicKeyLength: number;
  try {
    const base64 = jwk.pub.replace(/-/g, "+").replace(/_/g, "/");
    publicKeyLength = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")).length;
  } catch {
    throw new Error("ML-DSA public key must use valid base64url encoding.");
  }
  if (publicKeyLength !== ML_DSA_SIZES[algorithm as keyof typeof ML_DSA_SIZES]?.publicKey) {
    throw new Error("ML-DSA public key has an invalid length for the selected algorithm.");
  }
  return jwk;
}

/**
 * Creates a verification-only provider. It never accepts or stores private
 * key material and intentionally does not claim ML-DSA signing capability.
 *
 * Pass the Workers runtime crypto.subtle object. Registration succeeds only
 * when this provider is explicitly installed by the application.
 */
export function createCloudflareMlDsaVerifyProvider(
  subtle: CloudflareModernSubtleCrypto,
): PqcProvider {
  return {
    id: "cloudflare.workers.webcrypto.mldsa",
    algorithms: ML_DSA_ALGORITHMS,
    async verify(algorithm, publicKey, message, signature) {
      if (!(ML_DSA_ALGORITHMS as readonly string[]).includes(algorithm)) {
        throw new Error("Cloudflare ML-DSA provider does not support this algorithm.");
      }
      if (message.byteLength > MAX_MESSAGE_BYTES) {
        throw new Error("ML-DSA message exceeds the permitted size.");
      }
      const expectedSignatureLength = ML_DSA_SIZES[algorithm as keyof typeof ML_DSA_SIZES]?.signature;
      if (signature.byteLength !== expectedSignatureLength) {
        throw new Error("ML-DSA signature has an invalid length for the selected algorithm.");
      }
      const jwk = parsePublicJwk(publicKey, algorithm);
      let key: CryptoKey;
      try {
        key = await subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
      } catch {
        throw new Error("Workers Web Crypto cannot import this ML-DSA public key; check runtime support and compatibility flags.");
      }
      try {
        return await subtle.verify(
          algorithm,
          key,
          toArrayBuffer(signature),
          toArrayBuffer(message),
        );
      } catch {
        throw new Error("Workers Web Crypto ML-DSA verification failed.");
      }
    },
  };
}
