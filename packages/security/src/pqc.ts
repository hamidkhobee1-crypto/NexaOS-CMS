/**
 * Provider-neutral contracts for post-quantum cryptography.
 *
 * This module deliberately contains no cryptographic implementation. A provider
 * must be independently validated and runtime-tested before registration.
 */
export const PQC_ALGORITHMS = [
  "ML-KEM-768",
  "ML-KEM-1024",
  "ML-DSA-65",
  "ML-DSA-87",
  "SLH-DSA-SHA2-128s",
  "SLH-DSA-SHA2-128f",
] as const;

export type PqcAlgorithm = (typeof PQC_ALGORITHMS)[number];
export type PqcOperation = "encapsulate" | "decapsulate" | "sign" | "verify";

export interface PqcKeyHandle {
  readonly id: string;
  readonly algorithm: PqcAlgorithm;
  readonly purpose: "kem-private" | "signing-private";
}

export interface PqcEncapsulation {
  readonly ciphertext: Uint8Array;
  readonly sharedSecret: Uint8Array;
}

/**
 * Implementations own all private key material. A key handle is an opaque
 * provider-side reference, never private key bytes. Providers may expose a
 * subset of operations; capabilities are reported per algorithm and operation.
 */
export interface PqcProvider {
  readonly id: string;
  readonly algorithms: readonly PqcAlgorithm[];
  encapsulate?(algorithm: PqcAlgorithm, publicKey: Uint8Array): Promise<PqcEncapsulation>;
  decapsulate?(algorithm: PqcAlgorithm, privateKey: PqcKeyHandle, ciphertext: Uint8Array): Promise<Uint8Array>;
  sign?(algorithm: PqcAlgorithm, privateKey: PqcKeyHandle, message: Uint8Array): Promise<Uint8Array>;
  verify?(algorithm: PqcAlgorithm, publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array): Promise<boolean>;
}

export interface PqcCapability {
  readonly algorithm: PqcAlgorithm;
  readonly providerId: string;
  readonly operations: readonly PqcOperation[];
}

const KEM_ALGORITHMS = new Set<PqcAlgorithm>(["ML-KEM-768", "ML-KEM-1024"]);
const SIGNATURE_ALGORITHMS = new Set<PqcAlgorithm>([
  "ML-DSA-65",
  "ML-DSA-87",
  "SLH-DSA-SHA2-128s",
  "SLH-DSA-SHA2-128f",
]);

function isPqcAlgorithm(value: string): value is PqcAlgorithm {
  return (PQC_ALGORITHMS as readonly string[]).includes(value);
}

function operationsFor(provider: PqcProvider, algorithm: PqcAlgorithm): PqcOperation[] {
  if (KEM_ALGORITHMS.has(algorithm)) {
    return [
      ...(provider.encapsulate ? ["encapsulate" as const] : []),
      ...(provider.decapsulate ? ["decapsulate" as const] : []),
    ];
  }
  return [
    ...(provider.sign ? ["sign" as const] : []),
    ...(provider.verify ? ["verify" as const] : []),
  ];
}

function validateProvider(provider: PqcProvider): void {
  if (!/^[a-z][a-z0-9.-]{2,63}$/.test(provider.id)) {
    throw new Error("PQC provider identifier is invalid.");
  }
  if (!Array.isArray(provider.algorithms) || provider.algorithms.length === 0) {
    throw new Error("PQC provider must declare at least one algorithm.");
  }
  const unique = new Set<string>();
  for (const candidate of provider.algorithms as readonly string[]) {
    if (!isPqcAlgorithm(candidate) || unique.has(candidate)) {
      throw new Error("PQC provider declares an unknown or duplicate algorithm.");
    }
    unique.add(candidate);
    if (operationsFor(provider, candidate).length === 0) {
      throw new Error(`Provider declares no supported operation for ${candidate}.`);
    }
  }
}

export class PqcProviderRegistry {
  readonly #providers = new Map<string, PqcProvider>();

  register(provider: PqcProvider): void {
    validateProvider(provider);
    if (this.#providers.has(provider.id)) {
      throw new Error("PQC provider identifier is already registered.");
    }
    this.#providers.set(provider.id, provider);
  }

  getProvider(providerId: string): PqcProvider {
    const provider = this.#providers.get(providerId);
    if (!provider) throw new Error("Requested PQC provider is not registered.");
    return provider;
  }

  getProviderFor(algorithm: PqcAlgorithm, operation?: PqcOperation): PqcProvider {
    for (const provider of this.#providers.values()) {
      if (provider.algorithms.includes(algorithm) &&
        (!operation || operationsFor(provider, algorithm).includes(operation))) {
        return provider;
      }
    }
    throw new Error(operation
      ? `No registered provider supports ${operation} for ${algorithm}.`
      : `No registered provider supports ${algorithm}.`);
  }

  listCapabilities(): PqcCapability[] {
    const capabilities: PqcCapability[] = [];
    for (const provider of this.#providers.values()) {
      for (const algorithm of provider.algorithms) {
        capabilities.push({
          algorithm,
          providerId: provider.id,
          operations: operationsFor(provider, algorithm),
        });
      }
    }
    return capabilities;
  }

  hasProviderFor(algorithm: PqcAlgorithm, operation?: PqcOperation): boolean {
    return [...this.#providers.values()].some((provider) =>
      provider.algorithms.includes(algorithm) &&
      (!operation || operationsFor(provider, algorithm).includes(operation))
    );
  }
}
