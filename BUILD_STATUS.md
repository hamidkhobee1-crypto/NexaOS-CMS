# NexaOS 1.2.1 Build and Verification Status

## Implemented in this archive

- Independent customer deployment model with customer-owned GitHub repository, Cloudflare Worker, Turso database, R2 bucket and secrets.
- Browser installer, one-time installation key, initial owner/site creation, login, session, CSRF and role checks.
- Typed SQL repositories, four ordered migrations, migration checksum ledger and explicit foreign-key enforcement.
- Content management for pages and posts, draft/publish workflow and public page rendering.
- Server-rendered block editor with 13 built-in block types, add/edit/reorder/remove/save, authenticated preview and SEO metadata controls.
- Built-in module catalog and signed Declarative ZIP upload/update. Uploaded packages contain JSON block schemas only; uploaded executable code is not run.
- Three bundled themes with per-site installation and activation.
- R2 media library for JPEG, PNG, GIF and WebP images, plus PDF/TXT/CSV documents; public/private access, metadata and protected delivery.
- Product catalog, stock tracking, signed cart, multi-product checkout, order snapshots, manual/COD payment and guarded order/payment transitions.
- Fixed product creator identity `Dr.Hamid` in Core and database constraints.
- Customer deployment CLI, Cloudflare Worker config, GitHub CI/deployment workflows and project/security documentation.
- Administrator-only, read-only audit history with category filters, bounded pagination, actor attribution, and successful login/logout events.

## Maintenance changes in this pass

- Removed the page-builder spacer inline style, which was blocked by the strict `style-src 'self'` Content Security Policy. Spacing now uses a bounded CSS class scale.
- Added a regression test for CSP-compatible page-builder rendering.
- Added `rel="noopener noreferrer"` to the external-context shop preview link.
- Standardized GitHub Actions on Node.js 22.12.0, matching the declared minimum runtime.
- Added an administrator audit-log screen and navigation entry.
- Added successful login and logout audit events. Audit history remains append-only and the UI exposes no mutation operation.

## Checks executed in the artifact environment

- Python standard-library SQLite migration simulation: **4 migrations** exercised, including foreign keys, order/payment transitions, stock trigger, media tables and immutable product identity.
- Static security checks passed, including a regression check for inline styles blocked by the strict Content Security Policy. This is a source scan, not a penetration test.
- ZIP archive integrity and SHA-256 checksum are verified during packaging.
- The Node test suite, TypeScript check and production build were not run for 1.2.1 because npm dependencies were unavailable and the registry request timed out. The earlier 1.2.0 test result is not counted as verification of this archive.

## Not verified in the artifact environment

The npm registry timed out during dependency installation in the current environment. Therefore the following are explicitly not claimed as passing:

- TypeScript compiler and React Router type generation.
- Vite/React Router production build and Cloudflare Worker bundle.
- Live Turso connectivity and migrations against a customer database.
- Live R2 upload/download in a deployed Worker.
- Ed25519 package verification in a live Cloudflare Worker runtime.
- End-to-end browser tests and accessibility audit.
- Cloudflare deployment, custom-domain routing and production operation.
- Independent penetration test or OWASP ASVS certification.

The archive does not include `package-lock.json`. Run `npm install` in a network-enabled environment, review and commit the generated lockfile, then change CI/deployment installation to `npm ci` before relying on reproducible builds.

## Explicit feature boundaries in 1.2.0

- Page Builder is a server-rendered block editor, not a drag-and-drop visual canvas.
- Marketplace is a built-in first-party catalog plus signed Declarative ZIP upload, not a central public store with publisher accounts, ratings, remote search or automatic downloads.
- Third-party extensions are JSON block-schema packages only. No arbitrary JavaScript, TypeScript, PHP, WebAssembly, server routes or network access is allowed.
- Themes are three bundled first-party themes. Third-party theme ZIP installation is not included.
- Media supports selected raster images and PDF/TXT/CSV documents. No video/audio transcoding, image transformation pipeline or resumable multipart upload.
- Commerce supports manual coordination and cash-on-delivery only. Online payment gateways, tax/shipping calculation, coupons, customer accounts, automatic email, fulfillment and automated refunds are not included.
- One primary website is initialized per customer deployment. A full multi-site administration and domain-verification workflow are not included.
- Backup/restore interfaces are documented; complete automated external backup orchestration and a verified production restore drill are not included.
