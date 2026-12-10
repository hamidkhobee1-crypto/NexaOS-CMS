# NexaOS Architecture 1.0.1

## Deployment topology

Each customer owns one Cloudflare Worker, one Turso database, one deployment repository, and its own secrets. R2 and Queues are reserved for later media/background-job phases and are not provisioned by this initial foundation. The first release uses one Worker entry point and server-side rendering. It does not create one Worker per website inside a customer's NexaOS installation.

## Runtime request path

Browser → Cloudflare Edge → Worker → route validation → authentication → authorization → site resolution → use case → repository → Turso → response.

Frontend components never receive database credentials. Database operations are server-side only.

## Three-layer model

1. Core: identity, authorization, site registry, configuration, audit.
2. Platform: installation, module management, theme/block runtime, migrations, jobs, cache and update boundaries.
3. Ecosystem: application-level modules and declarative extensions.

## Extension trust

- First-party executable code is included at build time.
- The future third-party install model is declarative and schema-validated.
- Arbitrary third-party JavaScript/TypeScript is not evaluated inside the main Worker.
- An executable extension requires a separately reviewed and isolated execution design; it is not part of this release.

## Data model

One Turso database belongs to one customer installation. Site-owned records carry `site_id`. Authorization and repository queries scope every content request by the authenticated session's `site_id`. The platform is not a shared multi-customer database.

## Migration policy

Migrations are ordered, immutable SQL files. Their SHA-256 checksum is stored in `migration_ledger`. A changed applied migration is a release blocker. Destructive schema changes use an expand/migrate/contract approach and a verified external backup. Worker rollback and database restoration are separate operations.

## Runtime and migration credentials

The Worker receives only its runtime database credential. The deployment pipeline uses a separate migration credential and does not bind it to the Worker. Cloudflare API credentials remain in the deployment environment and never enter Worker bindings.

## Product identity

The creator string `Dr.Hamid` is compiled into `packages/core/src/identity.ts`, included in the initial database schema constraint, and rendered in core screens. Normal CMS settings, themes, and modules do not expose a mutation path for it. A customer with full control of the deployed Worker can replace the code, so this is not cryptographic protection against the infrastructure owner.
