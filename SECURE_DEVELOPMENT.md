# Secure Development Rules

1. Treat every browser field, hostname, header, uploaded file, extension manifest, and external API response as untrusted.
2. Use parameterized SQL only.
3. Keep all authorization checks server-side and close to the use case.
4. Scope site-owned queries by the site ID taken from the authenticated session.
5. Never accept a client-supplied role or site ID as an authorization decision.
6. Do not render untrusted HTML. Page content in the current release is plain text.
7. Do not add `eval`, `Function`, dynamic module imports, or arbitrary uploaded-code execution.
8. Do not place API credentials in code, browser bundles, logs, or `wrangler.jsonc`.
9. Keep migration and runtime database credentials separate.
10. Use immutable, checksum-verified migrations.
11. Add tests for authorization failure paths, not only successful operations.
12. Use review and pinned commits for third-party CI actions.
13. Do not log passwords, cookies, session values, database tokens, or installation keys.
14. Do not state that a security control is complete until its test evidence exists.
