# NexaOS Incident Response 1.2.0

## Severity

- Critical: confirmed RCE, cross-install data exposure, credential compromise or owner takeover.
- High: authorization bypass, private media disclosure, persistent Worker compromise or payment/order integrity compromise.
- Medium: authenticated abuse or limited data exposure requiring material preconditions.
- Low: informational issue without meaningful security impact.

## Response sequence

1. Preserve Cloudflare Worker, GitHub Actions and relevant Turso audit/deployment evidence.
2. Identify affected installation ID, Worker name, release version and artifact digest.
3. Revoke compromised Cloudflare, GitHub, Turso and extension signing credentials.
4. Rotate `SESSION_SECRET` and `RATE_LIMIT_SECRET` where compromise is plausible and invalidate sessions.
5. Disable the affected extension, route or integration; do not execute untrusted code to investigate.
6. Isolate the affected Worker if integrity is uncertain.
7. Export the Turso database (metadata and media bytes) to protected storage before destructive remediation.
8. Restore a known-good signed/reviewed release and verified backup where necessary.
9. Review account activity, order/payment changes, media access and extension audit events.
10. Patch, run security tests, deploy to staging, verify and then promote to production.
11. Document root cause, data scope, customer impact, timeline and corrective actions.

Do not delete logs or overwrite database evidence during containment. Automated incident orchestration and a central vendor alert service are not included in this release.
