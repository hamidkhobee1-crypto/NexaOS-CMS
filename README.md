# NexaOS CMS

**Created by Dr.Hamid**  
Independent modular website operating system — customer-owned deployment.

NexaOS is an independently deployed website platform built for Cloudflare Workers and Turso. Its first implementation provides the core installation path, an initial owner account, secure sessions, a site-scoped content repository, basic publishing, and a protected product identity. It is not a WordPress clone. Only the browser installation experience is inspired by the familiar step-by-step installation pattern.

## Deployment model

Each customer installation owns its own:

- GitHub deployment repository;
- Cloudflare Worker and deployment secrets;
- Turso database;
- domain and DNS configuration;
- data and backup responsibility.

The platform has no shared customer database and does not require a live connection to a central NexaOS service to serve an installed site.

## Implemented in this repository

- React Router SSR application on Cloudflare Workers;
- server-rendered, progressive-enhancement forms in the initial foundation (no client-side script bundle is injected; CSP blocks script execution);
- Turso connection through `@tursodatabase/serverless/compat`;
- checksum-verified, ordered SQL migration runner;
- one-time browser installer gated by a Worker secret;
- atomic initial owner/site installation batch;
- PBKDF2-HMAC-SHA-256 password hashing at 600,000 iterations;
- HMAC-digested opaque sessions and CSRF tokens;
- same-origin checks for state-changing forms;
- basic role checks and site-scoped content operations;
- serialized login-attempt insert and counter read before password verification;
- draft and publish state for text pages/posts;
- protected built-in creator identity `Dr.Hamid`;
- security headers, static security checks, and automated tests;
- local deployment CLI and GitHub Actions deployment workflow.

## Explicit scope limits of this ZIP

This is a working foundation, not a claim that every planned NexaOS capability is complete. The following are not implemented in this release: full visual Page Builder, general Marketplace, arbitrary ZIP extension installation, production theme marketplace, R2 media manager, ecommerce, analytics, a multi-site administration UI, external plugin sandbox, automated backup/restore orchestration, cryptographic vendor-release signing, and a completed third-party penetration test. The architecture and security requirements for these areas are documented in the root specification files. Do not expose these as completed product features.

## Requirements

- Node.js 22.12 or newer (Node.js 26 LTS is preferred for deployment workflows);
- npm 10 or newer;
- a Turso database and two separate database credentials where supported;
- a Cloudflare account with permission to deploy Workers;
- a GitHub private repository for the customer deployment;
- HTTPS for production.

## Install locally

1. Extract the ZIP on your computer. GitHub does not unpack an uploaded ZIP automatically.
2. Create an empty **private** GitHub repository for this customer deployment.
3. From the extracted project directory, initialize Git and push the project files to that private repository. Keep `.env` and `.dev.vars` out of Git; `.gitignore` already excludes them.
4. Install dependencies.
5. Run `npm run cli -- init` to create a local `.env` with unique session, rate-limit, and installation secrets.
6. Create a Turso database. Put its URL, a migration credential, and a separate runtime credential into `.env`.
7. Put a Cloudflare API token and account ID into `.env`. Keep `.env` out of Git.
8. Run the database migration and deploy commands.
9. Open the configured HTTPS domain, complete `/setup`, then run `npm run cli -- lock-installer` to remove the one-time installation secret from the Worker and local `.env`.

### Commands

```bash
npm install
npm run cli -- init
npm run cli -- deploy
```

For local development, copy `.dev.vars.example` to `.dev.vars`, fill in Worker binding values, and run `npm run dev`. `.dev.vars` is ignored by Git. The current foundation does not yet use R2 or Queues at runtime. The PBKDF2-HMAC-SHA-256 password policy uses 600,000 iterations; benchmark login and installation on the selected Cloudflare plan. If the Worker CPU limit is exceeded, a plan with a higher CPU allowance is required rather than weakening the password-hashing policy. The current UI intentionally uses server-rendered forms without client-side hydration; richer interactive editors will require a separately reviewed CSP nonce strategy before adding browser scripts. Never use production credentials in shared development environments.

## Configuration

`npm run cli -- init` creates `.env`. Complete these values:

| Variable | Purpose | Sent to Worker? |
|---|---|---:|
| `TURSO_DATABASE_URL` | Customer database URL | Yes, as `DB_URL` |
| `TURSO_MIGRATION_AUTH_TOKEN` | Schema migration credential | No |
| `TURSO_RUNTIME_AUTH_TOKEN` | Runtime database credential | Yes, as `DB_AUTH_TOKEN` |
| `CLOUDFLARE_API_TOKEN` | Wrangler deployment authentication | No |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account selector | No |
| `SESSION_SECRET` | Session and CSRF HMAC key | Yes |
| `RATE_LIMIT_SECRET` | Privacy-preserving login rate-limit digests | Yes |
| `INSTALLATION_KEY` | One-time browser installer credential | Yes, until installation is locked |

Use a separate migration credential and runtime credential. The migration credential is never configured as a Worker secret. The runtime credential should have only the permissions required for application reads and writes.

Production secrets are written through Wrangler secret input. They are not placed in `wrangler.jsonc`, browser code, or the Git repository.

## GitHub deployment

Add the following GitHub Actions secrets to the private customer repository:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `TURSO_DATABASE_URL`
- `TURSO_MIGRATION_AUTH_TOKEN`
- `TURSO_RUNTIME_AUTH_TOKEN`
- `SESSION_SECRET`
- `RATE_LIMIT_SECRET`
- `INSTALLATION_KEY`

The included workflow checks the installation state, runs type checking, tests, static security checks and the build before applying database migrations, binding runtime secrets and deploying the Worker. Deployments run from the protected `main` branch after review.

Before first deployment, update the Worker `name` in `apps/web/wrangler.jsonc` to a unique name. Deploy the Worker, bind and verify the customer-owned custom domain in Cloudflare, then open the installer through that exact HTTPS domain. The installer registers the request hostname as the initial site domain; it does not provide domain ownership verification itself.

## Dependency lockfile

Direct dependencies are pinned to exact versions in `package.json`. This ZIP does not include `package-lock.json` because the package registry was unreachable during artifact creation, so a full transitive dependency lock could not be generated and verified. Run `npm install` once in a network-enabled environment and commit the generated `package-lock.json`; subsequent CI runs should use `npm ci`. Do not claim reproducible dependency installation until that lockfile is committed.

## Database migrations

Migrations live only in `packages/database/migrations/`. Each applied file is recorded in `migration_ledger` with a SHA-256 checksum. An applied migration must never be edited. Add a new ordered migration instead. The migration runner refuses a changed checksum.

The first release does not provide automatic destructive database rollback. Use a verified database backup and restore plan before any destructive migration.

## Security

- The Worker executes no arbitrary uploaded executable code and no untrusted extension scripts.
- The first-party extension model is build-time; declarative packages are the intended future installable extension type.
- The current web UI does not accept raw HTML for page content.
- Installer completion is recorded in the database; the one-time Worker secret should then be deleted.
- `Dr.Hamid` is compiled into the product identity and is not editable through normal CMS settings. An account owner with full control of the deployed Worker can replace the software; absolute tamper-proof branding is not technically possible in customer-owned infrastructure.
- Static checks and unit tests are not a penetration test or a security certification.

Read `SECURITY.md`, `THREAT_MODEL.md`, `INSTALLATION.md`, and `OPERATIONS.md` before production use.

## License

This repository is marked proprietary. Do not redistribute it or publish it without authorization from the rights holder. Third-party dependencies retain their own licenses; see `THIRD_PARTY_NOTICES.md`.
