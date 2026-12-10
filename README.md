# NexaOS CMS 1.2.1

**Created by Dr.Hamid**  
Independent modular website operating system — customer-owned deployment.

NexaOS is an independently deployed website operating system. Each customer owns a separate GitHub deployment repository, Cloudflare Worker, Turso database, R2 bucket, credentials, domain and backups. One installation currently resolves and manages one primary site; multi-site administration and switching are not included in this release.

The browser installer uses a familiar step-by-step installation experience. This is the only part inspired by WordPress. NexaOS has its own Core, Platform Engine, Page Builder, Theme Engine, extension format and security model. It is not a WordPress clone and does not run PHP.

## Implemented capabilities in 1.2.1

### Core and installation

- React Router server-side rendering on Cloudflare Workers.
- Browser Installer with a one-time installation key and atomic initial owner/site creation.
- Local deployment CLI for initialization, prerequisite checks, deployment, installer locking, and extension signing support.
- Turso database adapter using `@tursodatabase/serverless/compat`.
- Ordered SQL migrations with SHA-256 checksums and migration ledger.
- Runtime database credential separated from the migration credential.
- Secure login/logout, PBKDF2-HMAC-SHA-256 password hashing, opaque server-side sessions, CSRF token validation, same-origin validation, role checks, and administrator-only audit history.
- Creator identity `Dr.Hamid` compiled into Core and protected from normal settings, themes, modules and public API mutation.
- Site-scoped content storage and append-only audit events. The administrator audit screen supports category filters and bounded pagination; successful login and logout are recorded.

### Content and Page Builder

- Page and post record creation, draft/publish state, public rendering for published pages.
- Block-based Page Builder with 13 built-in block types: Hero, Heading, Paragraph, Button, Image, Columns, Quote, Divider, Spacer, List, Card, CTA and Testimonial.
- Add, edit, reorder, remove, save and authenticated preview flows.
- Block Schema validation, safe links, public media reference checks and no raw HTML/JavaScript rendering.
- Per-page SEO title, description, canonical URL and index/noindex controls when the SEO module is active.
- The editor is server-rendered and form-based. It is not a drag-and-drop live canvas editor and does not ship client-side hydration scripts.

### Marketplace and extensions

- Built-in first-party catalog for Page Builder, Media Library, Commerce and SEO.
- Per-site install, enable, disable and audit history for catalog modules.
- Signed ZIP upload and version update for third-party Declarative block extensions.
- Ed25519 signature verification, SHA-256 package digest verification, reserved vendor namespace, strict ZIP path/size/compression validation and schema validation.
- Package contents are limited to `manifest.json`, `signature.json` and JSON block schemas under `blocks/`.
- Arbitrary uploaded executable code is never executed by the main Worker. External executable extensions are not supported.
- The current Marketplace is a built-in catalog plus signed package upload. It is not a centralized public marketplace service with remote search, publisher accounts, ratings or automatic vendor downloads.

### Themes

- Three first-party visual themes: Nexa Standard, Nexa Studio and Nexa Midnight.
- Install, activate and change theme per site.
- One active theme per site, enforced by a unique partial index.
- Theme changes do not delete content or product data.
- Third-party theme ZIP upload and a public theme marketplace are not included.

### Media library

- Cloudflare R2 object storage for JPEG, PNG, GIF and WebP images (maximum 8 MiB each).
- PDF, UTF-8 TXT and CSV document storage (maximum 12 MiB each).
- Public/private visibility, filename normalization, content-signature checks, SHA-256 metadata, per-site ownership and protected download routes.
- Image alt text and visibility editing.
- Deletion checks for references from page blocks and products.
- HTML, SVG, JavaScript, executable files, video/audio transcoding, image transformations and resumable multipart upload are not supported.

### Store and commerce

- Product catalog with SKU, slug, description, currency-aware minor-unit prices, optional stock and public image.
- Product draft, publish, edit and archive operations.
- Signed, site-scoped cart cookie; cart line/quantity limits; server-side price and stock revalidation at checkout.
- Multi-product checkout, immutable product/price snapshots in order lines and a restricted order-access cookie.
- Order list and manual status/payment administration.
- Payment methods in this release are manual coordination and cash-on-delivery only.
- Stock is deducted atomically when an administrator confirms payment; database triggers block invalid transitions and insufficient stock.
- Online payment gateways, shipping-rate calculation, taxes, coupons, customer accounts, automated email, returns/refund automation and fulfillment integrations are not included. A refund record does not automatically restore stock.

## Architecture boundaries

- **Core:** identity, authentication, authorization, installation state, site resolution, configuration, audit and database policy.
- **Platform Engine:** installer, extension manager, theme engine, block engine, media manager, cache boundaries, migrations and update/backup interfaces.
- **Application Ecosystem:** content, page builder, media, SEO and commerce modules.
- First-party executable code is included at build time. Third-party ZIP packages are Declarative and schema-only.
- Each customer installation has an independent database. The current version supports one primary website per installation; the data model includes `site_id` for scoped content.

## Technology

- Node.js 22.12 or newer, matching the runtime requirement and GitHub Actions configuration.
- TypeScript strict mode, React, React Router v8 Framework Mode, Vite and Cloudflare Vite Plugin.
- Cloudflare Workers for SSR/runtime; Cloudflare R2 for media; Cloudflare Queues are reserved for background work and are not required by the current feature flows.
- Turso with `@tursodatabase/serverless` compatibility client and parameterized SQL repositories.
- GitHub Actions and Wrangler for customer-owned deployment.

## Local setup

1. Extract the ZIP. GitHub does not unpack an uploaded ZIP automatically.
2. Create an empty private GitHub repository for the customer deployment and push the extracted project contents.
3. Install the pinned direct dependencies. This archive does not contain a generated transitive lockfile because the package registry was unreachable during artifact creation; generate and commit `package-lock.json` in a network-enabled environment before relying on reproducible CI installs.
4. Run `npm run cli -- init` to create a local `.env` with unique secrets.
5. Add the customer Turso and Cloudflare credentials to `.env`. Keep `.env` out of Git.
6. Run the CLI deployment after reviewing the configuration and the Worker's unique name.
7. Open the deployed HTTPS domain, complete `/setup`, and run `npm run cli -- lock-installer` to remove the one-time installer key from Worker and local `.env`.

```bash
npm install
npm run cli -- init
npm run cli -- deploy
```

## Configuration

| Variable | Purpose | Sent to Worker? |
|---|---|---:|
| `TURSO_DATABASE_URL` | Customer database URL | Yes (`DB_URL`) |
| `TURSO_MIGRATION_AUTH_TOKEN` | Privileged migration credential | No |
| `TURSO_RUNTIME_AUTH_TOKEN` | Runtime database credential | Yes (`DB_AUTH_TOKEN`) |
| `CLOUDFLARE_API_TOKEN` | Deployment authentication | No |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account selector | No |
| `SESSION_SECRET` | Session and CSRF HMAC key | Yes |
| `RATE_LIMIT_SECRET` | Cart, order-access and rate-limit HMAC key | Yes |
| `INSTALLATION_KEY` | One-time browser installer key | Until installer is locked |
| `EXTENSION_TRUSTED_PUBLIC_KEY` | Raw Ed25519 public key in Base64 | Yes, if signed ZIP install is enabled |
| `EXTENSION_TRUSTED_KEY_ID` | Signing key identifier | Yes, if signed ZIP install is enabled |

The private extension signing key must remain outside the repository and outside Cloudflare Worker secrets. Only its public key is configured in the customer deployment. Never put Cloudflare API credentials or migration tokens into the Worker.

## Validation commands

```bash
npm run typecheck
npm test
npm run security:check
npm run build
python tests/verify_migrations.py
```

The migration simulation uses Python's standard SQLite library. It validates the checked-in SQL logic, including foreign keys, order/payment state triggers, stock behavior, media schema and immutable product identity. It is not a live Turso integration test.

## Important runtime constraint

PBKDF2-HMAC-SHA-256 uses 600,000 iterations. Benchmark login and installation on the chosen Cloudflare Worker plan. If the selected CPU allowance is insufficient, use a plan with an adequate CPU allowance or adopt a separately reviewed authentication architecture. Do not silently weaken the password policy.

## Release and security status

For this 1.2.1 maintenance archive, the SQLite migration simulation and static security checks passed. The Node test suite, TypeScript check and production build could not be run because npm dependencies were unavailable and the registry request timed out. Do not treat the earlier 1.2.0 test count as a fresh verification of this archive.


This release has automated unit/architecture tests and static checks, but the artifact-generation environment could not complete dependency installation. Therefore TypeScript type-check, Vite/Worker production build, live Turso connectivity, Cloudflare deployment, end-to-end browser tests and independent penetration testing must pass in the customer's GitHub Actions environment before production use.

Read `BUILD_STATUS.md`, `INSTALLATION.md`, `SECURITY.md`, `THREAT_MODEL.md`, `OPERATIONS.md` and `EXTENSION_SDK.md` before deployment.

## License and product identity

NexaOS is proprietary software. The official product creator attribution is exactly **Dr.Hamid**. The identity is not editable through normal CMS settings, themes, modules or APIs. A customer with full control of their own Worker and deployment repository can technically replace the deployed program; absolute anti-tamper branding cannot be guaranteed in customer-owned infrastructure.

Third-party dependencies retain their own licenses. See `THIRD_PARTY_NOTICES.md`.
