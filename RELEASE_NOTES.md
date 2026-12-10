# NexaOS 1.2.1 — Release Notes

## Changes

- Added an administrator-only audit history screen with category filters and bounded pagination.
- Added successful login and session termination audit events.
- Exposed audit history from the administration navigation and dashboard shortcuts.
- Kept audit records append-only; the screen is read-only.

## Verification status

- Python SQLite migration simulation: passed (four migrations).
- Static security checks: passed.
- Node test suite and TypeScript/production build: not run in this environment because dependencies are not installed and npm registry access timed out.
- Live Turso, R2, Cloudflare Worker, browser and penetration tests: not performed.

See `BUILD_STATUS.md` for the complete implementation boundary and release gates.
