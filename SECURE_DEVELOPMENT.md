# NexaOS Secure Development Rules 1.2.0

1. Treat every browser field, hostname, header, cookie, file, manifest, database value and external response as untrusted.
2. Use parameterized SQL only.
3. Derive site/user/role scope from verified server-side session and hostname resolution.
4. Do not accept a client-supplied user role or site ID as an authorization decision.
5. Keep request-body parsing bounded while streaming.
6. Use exact-origin validation on state-changing public forms and session-bound CSRF for authenticated admin forms.
7. Render plain text by React escaping; do not add raw HTML rendering.
8. Do not add `eval`, `Function`, dynamic server code loading or arbitrary uploaded-code execution.
9. Do not add HTML, SVG, JavaScript, WebAssembly or executable assets to the upload allowlist.
10. Keep credentials out of source, public bundles, logs and `wrangler.jsonc`.
11. Keep migration and runtime database credentials separate.
12. Never edit an applied migration; add a new ordered migration.
13. Verify file magic bytes, byte size, ownership and access before serving uploaded content.
14. Require signatures and digests for third-party Declarative packages.
15. Keep extension private signing keys outside repositories and Worker bindings.
16. Add tests for denial paths and concurrency/race conditions, not only happy paths.
17. Pin external GitHub Actions to full commit SHA and use minimal token permissions.
18. Do not weaken password hashing or authorization to work around platform limits.
19. Do not state that a control is complete until its implementation and test evidence exist.
20. Do not claim ASVS certification or penetration testing without independent evidence.
