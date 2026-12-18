# NexaOS Threat Model

## Protected assets

- owner credentials and active sessions;
- customer content and site settings;
- Turso runtime and migration credentials;
- Cloudflare deployment credentials;
- product identity and vendor source;
- extension manifests and release artifacts;
- backups and audit events.

## Trust boundaries

1. Browser to Worker: all request data is untrusted.
2. Worker to Turso: authenticated libSQL connection carrying metadata and media bytes.
3. GitHub Actions to Cloudflare: deployment-only secret boundary.
4. Migration runner to Turso: privileged schema-change boundary.
5. Extension package to core: untrusted until validated; arbitrary executable extensions are blocked.

## Adversaries

- unauthenticated Internet user;
- authenticated low-privilege site user;
- malicious site author/editor;
- malicious or compromised package publisher;
- compromised dependency or CI action;
- holder of a leaked API token;
- customer infrastructure owner attempting to alter the deployed software.

## Key mitigations

- random opaque sessions with HMAC digest storage;
- CSRF token bound to the session and strict Origin checking;
- role checks and site-scoped repository queries;
- parameterized SQL;
- secure response headers;
- separate migration/runtime credentials;
- pinned GitHub Actions;
- no dynamic code evaluation or arbitrary extension runtime;
- installer one-time key and unique system installation row.

## Residual risks

- Customer account owners control their own deployed Worker and can replace its code, including product attribution.
- PBKDF2 cost must be benchmarked against the selected Cloudflare plan's CPU limits.
- The current release does not implement full MFA, per-tenant storage isolation beyond site-scoped keys, extension ZIP installation, or independent penetration testing.
- Third-party dependency vulnerabilities may emerge after release; dependency review and updates are required.
