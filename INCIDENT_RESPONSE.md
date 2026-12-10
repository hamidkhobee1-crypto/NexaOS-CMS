# Incident Response

## Severity

- Critical: confirmed remote code execution, cross-install data exposure, credential compromise, or owner-account takeover.
- High: authorization bypass, sensitive data exposure, or persistent compromise of a customer installation.
- Medium: limited abuse requiring authentication or substantial preconditions.
- Low: informational issue without meaningful security impact.

## Response sequence

1. Preserve relevant Worker and GitHub deployment logs.
2. Identify affected installation IDs and release digests.
3. Revoke compromised Cloudflare, Turso, GitHub, and session credentials.
4. Rotate `SESSION_SECRET` and `RATE_LIMIT_SECRET` where compromise is plausible; invalidate sessions.
5. Isolate the affected Worker or disable the affected integration.
6. Restore from a known-good release and verified backup if integrity is uncertain.
7. Review database audit events and external provider activity.
8. Patch, test, and deploy a signed/verified release when release signing is implemented.
9. Document root cause, scope, customer impact, and corrective actions.

Do not destroy logs or database evidence during containment. This document is a response procedure; automated incident orchestration is not implemented in the current foundation.
