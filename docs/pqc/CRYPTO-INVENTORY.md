# NexaOS PQC Platform — Cryptographic Inventory

**Document status:** Phase 0 source review  
**Reviewed baseline:** `main` at `18c4bdf1f022f9f2b3d727d6d bfb4135268c73a`  
**Product attribution:** Dr.Hamid

## Scope and method

This inventory is based on direct inspection of the repository's current source files and documentation. It is a source-level inventory, not a penetration test, formal cryptographic validation, or proof of runtime provider availability.

Files inspected:
- `packages/security/src/crypto.ts`
- `packages/security/src/session.ts`
- `packages/platform/src/extensions/package.ts`
- `scripts/sign-extension.mjs`
- `apps/web/wrangler.jsonc`
- `SECURITY.md`
- `THREAT_MODEL.md`
- `EXTENSION_SDK.md`
- `README.md`

## Observed cryptographic primitives

| Area | Current implementation | Purpose | PQC status |
|---|---|---|---|
| Password storage | PBKDF2-HMAC-SHA-256, 600,000 iterations, 128-bit random salt, 256-bit derived output | Password verification | Not a public-key primitive; retain pending password-hashing review |
| Session token storage | HMAC-SHA-256 keyed digest of opaque random token | Database token verifier | Symmetric primitive; not directly replaced by ML-KEM or ML-DSA |
| CSRF token binding | HMAC-SHA-256 with domain-separated input labels | CSRF token binding | Symmetric primitive; preserve domain separation |
| Random tokens | Web Crypto `crypto.getRandomValues` | Session and CSRF token entropy | Requires runtime CSPRNG assurance; not itself a PQC algorithm |
| Extension signing | Ed25519 via Web Crypto verification and Node.js signing | Authenticate declarative extension packages | Classical signature; migration candidate for ML-DSA or a carefully versioned dual-signature format |
| File/media metadata | SHA-256 is documented in README | Integrity metadata | Hash-based; not a public-key signature |
| Extension package digest | SHA-256 over sorted path and per-file digests | Canonical package content digest | Keep as a digest; signature algorithm is the migration boundary |
| Key exchange / data encryption | No ML-KEM or PQC key exchange was found in inspected files | Not established by this inventory | No PQC key establishment demonstrated |

## Findings

1. The existing security package is centered on Web Crypto HMAC, PBKDF2 and secure random generation.
2. Third-party extension packages are verified using Ed25519. The private signing key is documented as offline and outside the repository; the Worker receives a public key and key ID.
3. The extension signature format currently declares `algorithm: "Ed25519"`. It has no algorithm agility or key-version field beyond the key ID.
4. The current Wrangler configuration declares `nodejs_compat` and a compatibility date, but does not declare a PQC-specific compatibility flag.
5. No ML-KEM, ML-DSA, SLH-DSA, hybrid key establishment, PQC KMS, or PQC API service was found in the inspected source files.
6. The current README describes signed declarative extensions, but the Security Policy lists signed extension packages and ZIP installation as not yet implemented in its implementation-boundaries section. This documentation difference must be reconciled before claiming an operational extension signing feature.

## Risk and migration notes

- Do not replace HMAC, PBKDF2 or SHA-256 with ML-KEM or ML-DSA. They solve different cryptographic problems.
- ML-KEM is a key-encapsulation mechanism. It does not encrypt application payloads; use an authenticated symmetric cipher for payload encryption after deriving a session key.
- ML-DSA is a signature scheme and is the primary NIST-standardized candidate for migrating extension signatures.
- Ed25519 and ML-DSA signatures have different encodings and sizes. Existing packages must remain verifiable during a controlled migration.
- Do not claim post-quantum protection for browser-to-Worker TLS, Worker-to-database transport, or external clients merely because the application adds a PQC API.
- Cloudflare runtime support must be verified against the exact Workers compatibility date, flags, API surface and production runtime before implementation is enabled.

## Phase 0 conclusion

The first practical PQC migration boundary is **extension package signing**, because the repository already has an explicit Ed25519 signature format and an offline signing workflow. A second boundary is a new application-level key-establishment and envelope-encryption service for external integrations. Existing password hashing, HMAC session storage and SHA-256 content digests should remain separate controls.

No runtime PQC feature is enabled by this phase.
