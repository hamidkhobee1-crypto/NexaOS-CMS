# NexaOS Installation Guide

This guide describes a customer-owned installation. Infrastructure provisioning and browser installation are different operations.

## 1. Prepare customer accounts

Create a private GitHub repository for the deployment. Create a Turso database for this customer. Create a Cloudflare API token with only the permissions required to deploy the selected Worker and manage its Worker secrets. Do not reuse a broad personal access token.

Create two different Turso credentials where supported by the selected Turso plan:

- migration credential: used only by the migration runner and CI;
- runtime credential: used by the Worker for application queries.

The runtime credential must not be used by the migration runner. The migration credential must never be placed in Cloudflare Worker Secrets.

## 2. Prepare local configuration

After extracting the ZIP and installing packages, run:

```bash
npm run cli -- init
```

This creates `.env` with generated high-entropy session, rate-limit, and one-time installation secrets. The command refuses to overwrite an existing `.env`.

Complete the remaining account-specific values in `.env`. The file is ignored by Git.

## 3. Check prerequisites

```bash
npm run cli -- doctor
```

The command checks Node.js, required environment settings, and Wrangler availability. It does not claim that remote permissions are valid; deployment verifies those credentials with the provider.

## 4. Deploy

```bash
npm run cli -- deploy
```

The command:

1. runs type checking, unit/architecture tests, and static security checks;
2. builds the Worker and verifies the installation state;
3. applies pending SQL migrations using the migration-only credential;
4. writes runtime credentials and application secrets to Cloudflare Worker Secrets;
5. deploys the Worker.

The Worker name is configured in `apps/web/wrangler.jsonc`. Change it before deployment if the default name is already in use.

## 5. Complete browser installation

After deployment, bind the customer's verified custom domain to the Worker through Cloudflare and wait for HTTPS to become active. Open that exact HTTPS hostname and visit `/setup`. Enter the one-time installation key from the local `.env`, the site details, and the initial owner credentials. The password must be at least 14 characters. The installer records the hostname used for this request as the initial site domain.

The installer creates the first owner, initial site, membership, registered hostname, system installation record, and audit event in one database batch. Concurrent installation attempts are constrained by the unique system installation record.

After successful installation, run:

```bash
npm run cli -- lock-installer
```

This removes `INSTALLATION_KEY` from the Worker and local `.env`. If you added the key as a GitHub Actions secret, delete that repository secret manually after the successful installation. The setup route is also blocked by the database installation record.

## 6. Domain scope

The initial foundation does not include a domain-management UI. Register and verify the final customer domain in Cloudflare before completing `/setup`. If the domain changes later, do not point traffic at an unregistered hostname; domain-management operations require a future authenticated implementation.

## 7. GitHub Actions

In the customer deployment repository, configure these Actions secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `TURSO_DATABASE_URL`
- `TURSO_MIGRATION_AUTH_TOKEN`
- `TURSO_RUNTIME_AUTH_TOKEN`
- `SESSION_SECRET`
- `RATE_LIMIT_SECRET`
- `INSTALLATION_KEY`

The included workflow uses the migration credential only in the migration step. It writes the runtime credential to Worker Secrets. Do not expose secrets to pull-request workflows from untrusted forks.

## Recovery warning

This release does not provide an automated full backup/restore orchestration command. Before production use, establish and test a Turso database backup and R2/object backup strategy appropriate to the customer's enabled services. Do not run destructive migrations without a verified backup.
