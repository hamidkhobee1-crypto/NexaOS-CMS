# NexaOS CMS 1.2.6 — Release Notes

## 1.2.6 — Backup archive validation

- Added bounded ZIP archive parsing without extracting files to a filesystem.
- Validates ZIP entry paths, duplicate names, local headers, central directory structure, CRC-32, archive and manifest size limits.
- Validates manifest format/version, site identity and generation timestamp.
- Validates media metadata, site-scoped R2 object keys, object counts, per-object and aggregate sizes, archive paths and SHA-256 digests.
- Added an administrator-only upload and non-mutating restore preview.
- Registered the backup route and added it to the administrator navigation.
- Aligned Node.js runtime requirements with React Router 8 and pinned React Router 8.5.4.
- Declared isbot explicitly so React Router type generation does not trigger an implicit dependency installation.
- Added a guarded postinstall check for the React Router module-sync entry used by the published package.

## 1.2.4–1.2.5 — Site backup

- Replaced JSON-only export with a ZIP archive containing the site manifest and actual R2 media bytes.
- Verified media byte size and SHA-256 before packaging.
- Enforced object, manifest and archive size limits and rejected duplicate media IDs/object keys.
- Generated archive paths from validated identifiers rather than user-controlled paths.

## 1.2.2–1.2.3 — Audit and export

- Added expandable JSON details to the read-only audit history.
- Added site-scoped logical export and explicit exclusions for authentication secrets and global installation identity.

## Verification status

Local artifact checks for 1.2.6: 64 Node tests passed; static security checks passed; four SQLite migration/integrity scenarios passed. GitHub Actions, TypeScript build, live Turso/R2, deployed Worker, browser and independent penetration tests remain unverified until those checks run in connected environments.

## Remaining work

Actual restore/import, transactional rollback, scheduled backups, retention policies, off-account replication and a production restore drill are not implemented.
