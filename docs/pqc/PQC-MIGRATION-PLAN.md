# NexaOS PQC Platform — Migration Plan

**Status:** Phase 0 plan  
**Current baseline:** 1.2.6  
**Product attribution:** Dr.Hamid

## Phase 0 — Source inventory and threat review

Deliverables:
- `CRYPTO-INVENTORY.md`
- `PQC-ARCHITECTURE.md`
- this migration plan

Exit criteria:
- Existing cryptographic call sites and signature formats are inventoried.
- Runtime PQC capabilities are not assumed from documentation alone.
- Migration boundaries and non-goals are agreed.

## Phase 1 — Crypto Engine interfaces (no algorithm behavior change)

Create provider-neutral TypeScript interfaces and algorithm-suite identifiers. Add capability discovery that reports unsupported algorithms explicitly. Existing HMAC, PBKDF2, SHA-256 and Ed25519 behavior remains unchanged.

Tests:
- interface contract tests;
- unsupported-provider fail-closed tests;
- algorithm identifier parsing and version tests;
- no-secret-in-logs tests.

## Phase 2 — ML-DSA extension-signature migration

Introduce a versioned signature manifest. Preserve Ed25519 verification for existing packages. Add ML-DSA signing/verification only after a supported runtime/provider and interoperable test vectors are confirmed.

Tests:
- valid and invalid signature vectors;
- tampering and path canonicalization;
- key ID mismatch, revoked key and unknown algorithm;
- legacy package compatibility;
- downgrade rejection under PQC-required policy.

## Phase 3 — ML-KEM envelope service

Implement a versioned envelope format using a reviewed hybrid key-establishment profile and authenticated symmetric encryption. Keep the private decapsulation key behind an approved custody boundary.

Tests:
- KEM encapsulation/decapsulation vectors;
- AEAD tamper detection;
- nonce uniqueness policy;
- context and tenant binding;
- replay and downgrade resistance;
- rotation, revocation and recovery.

## Phase 4 — External Crypto API

Add tenant identity, API credential management, quotas, request-size limits, audit, rate limiting and documented client SDK contracts. Keep private key operations server-side.

Tests:
- tenant isolation and authorization matrix;
- abuse and resource-exhaustion tests;
- SSRF review for any callback or URL feature;
- secret redaction and audit integrity;
- API compatibility and SDK interoperability.

## Phase 5 — Security Center and operations

Expose actual provider capability, algorithm policy, key lifecycle, migration state and audit events. The UI must distinguish configured, available, tested and production-enabled states.

## Security review checklist

- SQL injection: parameterized queries and tenant-scoped access.
- XSS: output encoding and no untrusted HTML rendering.
- CSRF: same-origin and token binding for browser state changes.
- RCE: no arbitrary uploaded code or dynamic evaluation.
- SSRF: no arbitrary URL fetches in crypto services.
- Secrets: no private keys in source, logs, database metadata or ordinary backups.
- Downgrade: explicit minimum suite policy and fail-closed negotiation.
- DoS: bounded input sizes, quotas, CPU budgets and request timeouts.
- Key lifecycle: rotation, revocation, backup/recovery and incident procedures.

## Compatibility and release policy

Do not modify existing CMS endpoints or change the default signature policy in a minor release without a migration path. New PQC features remain opt-in until provider availability, interoperability and operational recovery are demonstrated. A breaking change to package formats or external API contracts requires a major-version decision and migration tooling.
