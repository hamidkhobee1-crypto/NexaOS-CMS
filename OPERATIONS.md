# NexaOS Operations 1.2.0

## Health checks

`GET /api/health` verifies Worker configuration and database readiness without returning credentials or raw internal error details. Configure Cloudflare Worker observability and monitor failures, CPU time, request volume and R2 operations.

## Deployment

Use the customer-owned private deployment repository. GitHub Actions must run typecheck, tests, static security checks, migration simulation, build, migration and deploy in order. Protect `main` and production environment approvals. The migration credential is used only by CI/CLI and is never bound to the Worker.

## Extension signing

Generate an Ed25519 key outside the repository. Keep the private key offline or in a protected release environment. Configure only the Base64 public key and key ID as Worker secrets. Rotate keys by a documented overlapping trust window and re-sign packages; do not silently replace a signing key.

## Database migrations

Migration files are ordered and immutable once applied. The migration runner checks SHA-256 checksums. Use expand/migrate/contract for schema changes. A Worker rollback does not roll back database state. Do not edit applied migrations or assume reverse SQL is safe.

## Media storage

R2 bucket must remain private. Worker binding name is `MEDIA_BUCKET`. Verify upload and private download behavior after deployment. Back up R2 objects and Turso metadata together; restoring only one side can leave orphaned objects or missing content.

## Commerce operations

- Publish only products with correct currency and inventory.
- Checkout recalculates all prices and stock on the server.
- Manual payments must be independently verified before using “Mark paid”.
- COD orders should be marked paid only after payment is received at delivery.
- The database decrements finite stock on the pending→paid transition.
- Refunding an order does not restore stock automatically; inspect returned goods before a separate inventory adjustment process.
- Pending unpaid orders do not reserve stock; an admin may be unable to confirm payment if another order consumes the last item first.

## Backup and recovery

A complete automated backup scheduler is not included. Operators must create Turso exports and R2 object backups using a customer-controlled process, encrypt them, store them outside the deployment account and test restore. A backup is verified only after an isolated restore and content/object integrity check.

## Capacity

Benchmark the PBKDF2 600,000-iteration cost against the selected Cloudflare Worker CPU allowance. Do not weaken the work factor to fit a quota. Monitor request/day, CPU time, memory, Turso rows read/written, database storage and R2 storage/operations.

## Known operational gaps in 1.2.0

No automated backup orchestration, email delivery, online payment provider, shipping/tax engine, live remote Marketplace, multi-site administration or independent penetration test is included.
