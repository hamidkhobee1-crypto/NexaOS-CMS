# NexaOS CMS 1.2.6

**Created by Dr.Hamid**  
Independent modular website operating system — customer-owned deployment.

NexaOS runs as an independent installation for each customer: one GitHub deployment repository, Cloudflare Worker, Turso database, R2 bucket, secrets and domain. This release manages one primary website per installation; multi-site administration is not included.

## Implemented modules

- **Core and installation:** browser installer, one-time installation key, owner account, login/logout, server-side sessions, CSRF validation, role checks, site resolution and append-only audit events.
- **Content:** pages and posts, draft/publish workflow, SEO metadata and public rendering.
- **Page Builder:** 13 validated block types with add, edit, reorder, remove, save and authenticated preview. The editor is form-based, not a drag-and-drop canvas.
- **Themes:** three bundled themes with per-site installation and activation.
- **Marketplace:** first-party module catalog and signed Declarative ZIP extensions. Third-party packages contain JSON block schemas only; arbitrary uploaded executable code is never run.
- **Media:** R2 storage for supported raster images and PDF/TXT/CSV files, with site-scoped ownership, content validation, SHA-256 metadata and protected delivery.
- **Commerce:** product catalog, stock tracking, signed cart, multi-product checkout, order snapshots and manual/COD payment handling. Online gateways, automated refunds, tax and shipping calculations are not included.
- **Audit:** administrator-only read-only event history with filters, pagination and expandable JSON details.
- **Backup:** administrator-only site export ZIP containing a manifest and verified R2 media bytes. Limits: 500 media objects, 12 MiB per object, 32 MiB total media, 16 MiB manifest and 48 MiB archive.
- **Restore validation:** uploaded ZIP files are checked for supported ZIP structure, CRC, site identity, manifest version, safe media paths, media sizes and SHA-256. This is a non-mutating preview only; it does not restore Turso or R2.

## Architecture

- **Core:** identity, sessions, authorization, installation state, site resolution, configuration, audit and data-access policy.
- **Platform Engine:** installer, module registry, declarative extension manager, theme engine, block engine, media manager and migrations.
- **Application modules:** content, page builder, media, SEO and commerce.
- **Runtime:** React Router 8.5.4 SSR on Cloudflare Workers, with the Node.js 22.22.0+ baseline and explicit isbot dependency.
- **Database:** Turso through the serverless compatibility client.
- **Object storage:** Cloudflare R2.
- **Delivery:** GitHub Actions and Wrangler.

## Requirements

- Node.js 22.22.0 or newer.
- Python 3 for the SQLite migration simulation.
- Cloudflare account with a Worker and R2 bucket.
- Turso database with separate migration/runtime credentials.
- GitHub repository secrets for deployment.

## Local setup

1. Push the extracted project files to a private GitHub repository.
2. Install dependencies and initialize the local environment.
3. Configure Turso and Cloudflare values in .env; never commit .env.
4. Configure GitHub Actions secrets before manually starting the deployment workflow.
5. Deploy, open /setup, create the owner account, and lock the one-time installer key.

Commands: npm install · npm run cli -- init · npm run cli -- deploy

## Configuration

| Variable | Purpose |
|---|---|
| TURSO_DATABASE_URL | Turso database URL |
| TURSO_MIGRATION_AUTH_TOKEN | Privileged migration credential; CI only |
| TURSO_RUNTIME_AUTH_TOKEN | Runtime database credential |
| CLOUDFLARE_API_TOKEN | Wrangler deployment token |
| CLOUDFLARE_ACCOUNT_ID | Cloudflare account |
| SESSION_SECRET | Session and CSRF HMAC secret |
| RATE_LIMIT_SECRET | Cart/order-access HMAC secret |
| INSTALLATION_KEY | One-time browser installer key |

Use .env.example and .dev.vars.example as configuration references. Secrets belong in local .env or GitHub Actions Secrets, not source files or commits.

## Verification

Run npm run typecheck, npm test, npm run security:check, npm run build and python tests/verify_migrations.py.

The local artifact test run for 1.2.6 recorded 64 Node tests passing, static security checks passing and four SQLite migration/integrity scenarios passing. These are local artifact checks. GitHub Actions must run against the repository branch before these changes are treated as CI-verified. TypeScript build, live Turso/R2, deployed Worker, browser and independent penetration tests remain release gates.

## Important boundaries

- Backup generation is synchronous and in-memory with explicit size limits.
- Restore execution, transactional rollback, scheduled backups, retention, off-account replication and a production restore drill are not implemented.
- The GitHub deployment workflow is manual and requires the deployment secrets listed above.
- A customer who controls their own Worker source can technically modify deployed product identity; Dr.Hamid is protected from ordinary CMS settings and extension interfaces, not complete source replacement.
- Read BUILD_STATUS.md, INSTALLATION.md, SECURITY.md, THREAT_MODEL.md, OPERATIONS.md and EXTENSION_SDK.md before production deployment.
