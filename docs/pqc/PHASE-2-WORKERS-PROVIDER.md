# Phase 2 — Cloudflare Workers ML-DSA Verification Provider

**Status:** Provider adapter implemented; cryptographic runtime verification and extension-format integration are not yet production-enabled.

## Runtime basis

Cloudflare Workers documents ML-DSA-65 and ML-DSA-87 support in Web Crypto behind the opt-in `webcrypto_modern_algorithms` compatibility flag. This adapter uses that native runtime implementation rather than bundling a JavaScript/WASM primitive.

The adapter is verification-only. It imports a public JWK with `kty: "AKP"` and a `crv` matching the requested ML-DSA algorithm. It does not accept private key material, create signing keys, or claim signing capability.

## Changes

- `packages/security/src/pqc.ts`: provider capabilities are now operation-specific, allowing a verifier-only provider to be represented accurately.
- `packages/security/src/pqc-cloudflare.ts`: bounded ML-DSA-65/87 public-JWK verification adapter for Workers Web Crypto.
- `tests/pqc-provider.test.ts`: registry operation-capability tests and adapter tests using a controlled Web Crypto test double.

## Deployment requirements

Before registering this provider in a Worker:
1. Enable `webcrypto_modern_algorithms` in the target Worker's Wrangler compatibility flags.
2. Verify `ML-DSA-65` and `ML-DSA-87` import and verification against published NIST test vectors in the deployed Workers runtime.
3. Verify cross-implementation interoperability with a separately maintained ML-DSA implementation.
4. Test invalid signatures, malformed JWKs, key rotation, revocation, CPU limits and maximum supported input sizes.
5. Confirm the JWK export/import profile used by the signer matches Workers' documented `AKP` JWK handling.

No compatibility flag is enabled in the production Wrangler configuration by this change. No extension package is accepted using ML-DSA yet. Ed25519 behavior is unchanged.

## Security limitations

- Unit tests use a test double and do not prove cryptographic correctness or Workers runtime support.
- A verifier-only adapter cannot sign extension packages.
- This does not provide PQC TLS for visitors, origins, Turso or other external connections.
- No private key is stored in Turso, R2, source control or this adapter.
- No FIPS validation or certification is claimed.

## Exit criteria

The next integration phase may update the extension signature format only after deployed Worker known-answer tests and cross-implementation tests pass, and after an offline ML-DSA signing workflow and key-custody design are selected.
