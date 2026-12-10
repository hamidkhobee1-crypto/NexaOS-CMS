# NexaOS Database Schema

The initial schema is implemented in `packages/database/migrations/0001_initial.sql`.

## Tables

| Table | Purpose | Scope |
|---|---|---|
| `system_installation` | One-time installation state and product identity | Installation |
| `users` | User identities and password hashes | Installation |
| `sites` | Customer-owned websites | Site |
| `site_domains` | Hostnames registered to sites | Site |
| `site_memberships` | User roles in each site | Site |
| `sessions` | Opaque authenticated sessions | User + Site |
| `content_items` | Pages and posts | Site |
| `site_settings` | Site configuration | Site |
| `installed_extensions` | Installed extension metadata | Installation |
| `audit_events` | Administrative and security-relevant actions | Installation |
| `login_attempts` | Hashed principal/IP throttling records | Installation |
| `migration_ledger` | Immutable migration checksum ledger | Database |

## Integrity rules

- Runtime connections execute and verify `PRAGMA foreign_keys = ON`; Turso documents foreign-key enforcement as off by default for SQLite compatibility.

- Primary identifiers are UUID strings except the singleton installation row.
- Site content is always scoped by `site_id` in application SQL.
- Applied migration files are immutable.
- Migration checksum mismatch stops migration.
- User passwords are never stored as plaintext.
- Session and rate-limit tokens are stored as HMAC digests, not raw tokens.
- The initial schema constrains `system_installation.creator` to `Dr.Hamid`.

## Planned schema areas, not yet implemented

Content revisions, taxonomy, menus, media assets, module permissions, module settings, theme settings, webhooks, API tokens, MFA credentials, backup manifests, job queues, and advanced analytics require later migrations.
