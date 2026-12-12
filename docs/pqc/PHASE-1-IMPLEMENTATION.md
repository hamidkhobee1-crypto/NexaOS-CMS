# Phase 1 — PQC Provider Contracts

**Status:** Provider-neutral contract implemented; no cryptographic provider is installed or enabled.

## Files

- `packages/security/src/pqc.ts`: algorithm identifiers, opaque key handles, provider contract and fail-closed provider registry.
- `tests/pqc-provider.test.ts`: registry, capability reporting and invalid-provider tests.

## Security boundaries

- No cryptographic primitive is implemented in this phase.
- No provider is registered by default; capability inventory is empty until a real provider is explicitly integrated.
- Private keys are represented by opaque provider-side handles and are not passed as raw key bytes to the registry.
- The registry rejects unknown algorithms, duplicate provider identifiers and providers missing required operation methods.
- Algorithm presence in the type system is not evidence of runtime support, FIPS validation or production readiness.

## Validation still required

Run the repository typecheck and test suite in CI. Provider-specific known-answer tests, interoperability, runtime support, key custody and performance are intentionally deferred to the provider integration phase.
