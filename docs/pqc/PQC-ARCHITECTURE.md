# NexaOS PQC Platform — Target Architecture

**Status:** Proposed architecture; no PQC runtime is enabled by this document.  
**Baseline:** NexaOS CMS 1.2.6  
**Product attribution:** Dr.Hamid

## Product objective

Evolve NexaOS into a reusable cryptographic services platform for NexaOS itself and independently authenticated external websites, applications and APIs. The platform must not imply that a caller is quantum-safe merely because it can reach a PQC endpoint.

## Design principles

1. Preserve the existing CMS interfaces and default behavior.
2. Keep cryptographic providers behind stable interfaces.
3. Prefer platform-native, standards-conformant implementations where support is verified; do not implement cryptographic primitives from scratch.
4. Keep private keys outside source control, application databases, logs and backups.
5. Version every key, algorithm suite and envelope format.
6. Fail closed when a required algorithm or key is unavailable; never silently downgrade.
7. Retain legacy verification only for explicitly supported historical artifacts and a documented migration window.
8. Separate key establishment, payload encryption, signatures, hashing and password hashing.
9. Treat external API access as a security product: authentication, tenant isolation, quotas, audit, abuse controls and key revocation are mandatory.
10. Publish capability claims only after runtime and interoperability tests.

## Logical components

- **Crypto Engine:** stable interfaces for KEM, signature, digest and AEAD operations.
- **Provider Registry:** selects a provider by explicit algorithm-suite ID and deployment capability.
- **Key Manager:** key identifiers, lifecycle state, rotation, revocation and metadata. Private-key custody is delegated to an appropriate secret/KMS boundary.
- **Envelope Service:** versioned hybrid key establishment and authenticated payload encryption for supported clients.
- **Signature Service:** signing and verification for extension packages, release manifests and API artifacts.
- **API Gateway:** authenticated tenant-scoped access, quotas, request validation and audit events.
- **Crypto Inventory:** reports algorithm usage and migration status without exposing key material.
- **Security Center:** policy configuration, key status, audit history and capability reporting.

## Standards baseline

- **ML-KEM (FIPS 203):** key encapsulation; candidate for establishing shared secrets.
- **ML-DSA (FIPS 204):** digital signatures; candidate for new extension/package signatures.
- **SLH-DSA (FIPS 205):** hash-based digital signatures; optional alternative for selected long-term signing use cases.
- **AES-256-GCM:** authenticated symmetric encryption for payloads after secure key establishment.
- **SHA-256 / SHA-384:** digest functions as required by the selected protocol profile.
- **HKDF:** derive purpose-specific keys from shared secret material with explicit context and domain separation.

Standards selection does not by itself establish implementation validation or regulatory certification.

## Hybrid migration model

During migration, use a reviewed hybrid key-establishment construction combining an approved classical component and ML-KEM, with a protocol-specific combiner and explicit transcript/context binding. Do not concatenate secrets ad hoc. The exact construction must be selected from a maintained, interoperable protocol specification and independently reviewed before production.

For signatures, define a versioned package format that can carry both a legacy Ed25519 signature and an ML-DSA signature during the transition. Verification policy must state which signatures are mandatory at each release epoch. A verifier must not accept a weaker signature after policy requires PQC verification.

## External service boundary

External consumers use authenticated, tenant-scoped API credentials. API credentials are not cryptographic private keys. Private signing and KEM decapsulation keys must never be returned through the API. Define per-tenant key namespaces, quotas, rotation, revocation, audit retention, request-size limits and abuse controls before exposing endpoints publicly.

## Deployment mapping

- **Cloudflare Workers:** request handling and supported cryptographic operations, only after runtime capability tests.
- **Turso:** non-secret metadata such as key IDs, algorithms, tenant ownership, lifecycle state and audit references. Never store raw private keys here.
- **Cloudflare secrets or external KMS/HSM:** credentials and private-key custody only where the service's security model and supported algorithms are verified.
- **R2:** encrypted artifacts and signed public manifests; never use it as an unprotected private-key store.
- **GitHub Actions:** build, tests and release verification. Signing private keys remain outside ordinary CI.

## Explicit non-goals

- Replacing TLS or claiming network-level PQC by adding an application endpoint.
- Replacing PBKDF2, HMAC or SHA-256 with ML-KEM/ML-DSA.
- Storing private keys in Turso or source control.
- Arbitrary plugin code execution.
- Home-grown cryptographic algorithms or unreviewed hybrid constructions.
- Claiming FIPS validation, certification or quantum immunity without evidence.

## Release gates

A PQC capability may be marked production-ready only after: provider/runtime verification; published test vectors; negative and malformed-input tests; cross-implementation interoperability; key rotation and revocation tests; downgrade resistance tests; tenant isolation tests; performance/CPU/memory tests on the target Workers plan; operational recovery tests; and independent cryptographic review.
