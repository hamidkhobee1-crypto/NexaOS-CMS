# NexaOS Security Policy 1.0.1

## Security target

Engineering target: OWASP ASVS 5.0 Level 2 for applicable controls, with selected stricter controls for identity, authorization, secrets, release integrity, and extension handling. This repository has not been independently certified or penetration-tested.

## Mandatory design controls

- Default-deny authorization.
- Server-side permission checks for every protected operation.
- Parameterized SQL only.
- Explicit `PRAGMA foreign_keys = ON` activation and verification for every runtime database client.
- Same-origin checks on browser state-changing actions.
- Opaque, random session tokens stored as HMAC digests.
- `Secure`, `HttpOnly`, `SameSite=Lax`, host-only session cookie.
- Separate non-HttpOnly CSRF cookie bound to a server-side HMAC digest.
- Password hashing via PBKDF2-HMAC-SHA-256, 600,000 iterations, random 128-bit salt.
- Runtime and migration database credentials separated.
- No credentials in source files or `wrangler.jsonc`.
- No arbitrary uploaded-code execution.
- Plain-text page body in this release; no raw HTML rendering.
- Public and private responses must not share public cache entries.
- Product identity is compiled into core code and not configurable through normal settings.

## Threats in scope

SQL injection, XSS, CSRF, SSRF, broken access control, IDOR, session theft, credential stuffing, malicious uploads, ZIP traversal/bombs, dependency compromise, deployment-secret exposure, and malicious declarative package metadata.

## Current implementation boundaries

Implemented in this foundation: parameterized queries, same-origin validation, HMAC-digested sessions, CSRF binding, password hashing, basic role checks, login attempt throttling, security response headers, site-scoped content queries, one-time installation key, and static source checks.

Not yet implemented: MFA/passkeys, full recovery workflow, R2 upload pipeline, full CSP nonce integration, a comprehensive per-route authorization matrix, end-to-end signed extension installation and registry integration, package quarantine, external WAF policy automation, centralized security monitoring, and an independent penetration test. A bounded ZIP inspection and Ed25519 signature-verification function exists in `packages/platform/src/extensions/package.ts`, but this does not by itself establish a complete production extension installation pipeline.

## Reporting

Do not publish exploitable vulnerabilities in public issues. Report them privately to the repository owner with steps to reproduce, impact, and affected release. Rotate any suspected leaked credential immediately.
