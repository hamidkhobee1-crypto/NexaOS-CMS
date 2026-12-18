# NexaOS Database Schema 1.2.0

## Database ownership

Each customer installation owns one Turso database. Customer databases are not shared. The current installation provisions one primary site, while site-owned tables carry `site_id` for explicit scoping and future expansion.

## Migration policy

All migrations live in `packages/database/migrations/` and are ordered by four-digit prefix. The migration ledger stores each migration ID, SHA-256 checksum and applied timestamp. Applied files are immutable. Never edit an applied migration; add a new migration.

The database client explicitly enables and verifies SQLite foreign-key enforcement because the default is not assumed.

## Migration inventory

- `0001_initial.sql`: immutable product installation identity, users, site, domains, memberships, sessions, content, settings, audit log, login attempts and migration ledger.
- `0002_visual_store_media_extensions.sql`: page documents, site-scoped extensions, extension files, image media, products, orders, order items, marketplace events, SEO and commerce state/stock triggers.
- `0003_theme_system.sql`: per-site theme installation, one-active-theme partial index, theme events and backfill of the default theme.
- `0004_media_files.sql`: non-executable PDF/TXT/CSV media metadata.

## Main entities

### System and identity

- `system_installation`: singleton installation record. `product_id` must be `nexaos`; `creator` must be exactly `Dr.Hamid`. Update/delete triggers prevent normal mutation.
- `users`: account credentials and active/disabled state.
- `site_memberships`: role assignment for each user on the initial site.
- `sessions`: token digest, CSRF digest, user/site scope and expiry.

### Site and content

- `sites`: site metadata, locale, timezone and status.
- `site_domains`: host-to-site mapping and primary/verification timestamps.
- `content_items`: page/post content, slug, status and author.
- `page_documents`: versioned Page Builder documents.
- `site_seo`: per-page title, description, canonical URL and index control.

### Extensions and themes

- `installed_extensions`: per-site first-party/declarative extension registration.
- `extension_files`: validated JSON block schema documents.
- `marketplace_events`: installation, activation, update and removal history.
- `installed_themes`: installed theme registry with at most one active theme per site.
- `theme_events`: theme install/activation history.

### Media

- `media_assets`: image object metadata, ownership, visibility and SHA-256.
- `media_files`: PDF/TXT/CSV object metadata and access visibility.
- Media bytes are stored in Turso table `media_object_bytes` (BLOB, migration 0006); object keys include site ID and asset ID.

### Commerce

- `store_products`: SKU, slug, title, currency, minor-unit price, stock and status.
- `store_orders`: customer snapshot, idempotency token digest, total, payment method/status and order status.
- `store_order_items`: immutable product/title/price/quantity snapshots.
- Triggers prevent invalid payment/status changes and decrement finite inventory once on the transition to paid.

## Ownership and integrity rules

- Every site-scoped query includes the authenticated site's `site_id`.
- Client-supplied site IDs do not grant access.
- Cross-site foreign keys include the site ID where a relationship is site-owned.
- Product image references must belong to the same site.
- Order items reference same-site products and orders.
- Audit and installation identity rows are append-only/immutable at the database boundary where defined.

## Money

Prices are stored as integers in currency minor units. Currency fraction digits are derived from `Intl.NumberFormat` for the currency code. Floating-point currency totals are not stored.

## Operational cautions

The commerce stock trigger decrements stock when a payment is confirmed. The system does not reserve stock when an unpaid order is created. Refunds do not automatically replenish inventory. Verify manual payment before setting payment status to paid.

There is no destructive migration rollback. Use a verified database export/backup and a tested restore path before destructive changes.
