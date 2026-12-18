# NexaOS CMS 1.2.6 — Build and Verification Status

## Implemented

- Customer-owned Cloudflare Worker and Turso database (metadata and media bytes) architecture.
- Browser installer, owner account, login/logout, server-side sessions, CSRF validation and role-based authorization.
- Six ordered SQLite-compatible migrations with checksum ledger and foreign-key enforcement.
- Content pages/posts, publication state, SEO metadata and public rendering.
- Validated block-based Page Builder with 13 block types and authenticated preview.
- Built-in module catalog, signed Declarative ZIP extensions and three bundled themes.
- Media library with site-scoped object keys, Turso BLOB byte storage, MIME/signature validation, SHA-256 metadata and protected delivery.
- Product catalog, stock tracking, signed cart, checkout, order snapshots and manual/COD payment handling.
- Append-only administrator audit history with filters, bounded pagination and expandable JSON detail display.
- Site-data export and ZIP backup containing manifest plus verified media object bytes read from Turso.
- Non-mutating backup archive validation and restore preview in the administrator panel.
- GitHub Actions CI and manual deployment workflows.

## Backup and restore boundary

The ZIP backup includes site-scoped database records and supported media objects stored in Turso. Sessions, login-attempt records, password hashes and global installation identity are excluded. Backup limits: 500 media objects, 12 MiB per object, 32 MiB aggregate media, 16 MiB manifest and 48 MiB total archive.

The restore validator rejects unsupported ZIP formats, invalid directory metadata, CRC mismatches, unsafe paths, duplicate entries, unsupported manifest versions, mismatched site IDs, invalid media metadata, missing media and SHA-256 mismatches.

**Restore is not implemented.** The current upload flow only validates an archive and returns a preview. It does not write to Turso. Transactional import, object restoration, rollback, scheduled backups, retention and off-account replication remain outstanding.

## GitHub Actions verification

Main branch CI run 48665564035 completed successfully on Node.js 22.22.0:

- TypeScript type generation and compiler: passed.
- Node test suite: 64 passed, 0 failed.
- Static security source checks: passed. This is not a penetration test.
- SQLite migration/integrity simulation: four migrations passed.
- React Router/Vite production build: passed.

## Not verified

- Live Turso connectivity and migration on a customer database.
- Live media upload/download from a deployed Worker.
- Cloudflare deployment and custom-domain routing.
- Browser end-to-end, accessibility and load testing.
- Independent penetration test or OWASP ASVS certification.

The repository does not include a generated package lockfile. Generate and commit package-lock.json in a network-enabled environment before switching CI to npm ci.

## Product boundaries

- One primary website per deployment; multi-site administration and domain verification are not included.
- Page Builder is a server-rendered form editor, not a drag-and-drop canvas.
- Third-party extensions are declarative JSON schemas only; uploaded executable code is not run.
- Marketplace is a built-in catalog and package upload, not a public multi-publisher marketplace.
- Themes are three bundled first-party themes.
- Commerce currently supports manual coordination and cash-on-delivery only.
- Dr.Hamid is fixed in normal CMS settings and data constraints. A deployment owner with full source control can technically replace the Worker program.
