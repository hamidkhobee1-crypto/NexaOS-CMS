# NexaOS Operations Guide

## Environments

Use separate customer databases, Worker names, and secrets for development, staging, and production. Never point a test deployment at production data.

## Deployment

The CLI runs type checks, tests and static security checks, builds the Worker, verifies installation state, applies migrations, binds Worker secrets, and deploys. GitHub Actions performs the same controlled path from the protected main branch.

## Secrets

- `CLOUDFLARE_API_TOKEN`: deployment environment only.
- `CLOUDFLARE_ACCOUNT_ID`: deployment environment selector.
- `TURSO_MIGRATION_AUTH_TOKEN`: migration process only.
- `TURSO_RUNTIME_AUTH_TOKEN`: Worker runtime only.
- `SESSION_SECRET`: Worker HMAC key.
- `RATE_LIMIT_SECRET`: Worker digest key.
- `INSTALLATION_KEY`: one-time installer gate; delete it after setup.

Rotate credentials after suspected exposure. Token rotation must be deployed and verified before revoking the old token.

## Database changes

Add a new numbered migration. Never modify a migration that has already been applied. Use expand/migrate/contract for any future breaking schema change. Back up before destructive changes.

## Monitoring

`GET /api/health` returns service and database readiness without returning credentials or internal error details. Enable Cloudflare Worker observability and review provider logs. Do not log passwords, cookies, tokens, full authorization headers, or sensitive content.

## Backup and recovery

Automated full backup orchestration is not implemented in the current ZIP. Before production use, define a database export frequency, retention, encryption, off-account storage, restore drill, and recovery objectives. A backup is not considered verified until a restore test succeeds.

## CPU and capacity

PBKDF2 at 600,000 iterations is chosen as a security baseline. Benchmark login and installation on the selected Worker plan. Do not silently reduce the work factor to fit a free CPU limit. Upgrade the plan or choose a reviewed authentication architecture if the workload exceeds the available CPU budget.
