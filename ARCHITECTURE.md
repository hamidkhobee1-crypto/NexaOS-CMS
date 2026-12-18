# NexaOS Architecture 1.2.0

## Deployment topology

One customer deployment consists of one GitHub deployment repository, one Cloudflare Worker, one Turso database (metadata and media bytes), independent secrets and customer-owned domains. There is no shared customer database and no mandatory runtime dependency on a central NexaOS service.

The current 1.2.0 product manages one primary website per deployment. Site-scoped data is modeled with `site_id`, but multi-site administration and site switching are not implemented.

## Three-layer architecture

### Core

Identity, sessions, authorization, installation record, site/domain resolution, configuration, audit and data-access policy.

### Platform Engine

Installer, module registry, extension manager, theme resolver, block schema validation/rendering, media routes, migration system, update boundaries and operational CLI.

### Application Ecosystem

Content/pages, SEO, media library, commerce and Declarative extension blocks.

## Runtime request path

Browser → Cloudflare Edge → Worker fetch handler → route validation → site resolution → authentication/session → authorization → use case → parameterized repository → Turso → response.

Public routes resolve the site from a verified hostname. Protected routes use the authenticated session's site ID; a client-provided site ID is never an authorization decision.

## Framework/runtime

- React Router v8 Framework Mode with SSR.
- Vite and Cloudflare Vite Plugin.
- TypeScript strict mode.
- One Worker entry point with route handlers.
- Turso serverless compatibility client.
- Media bytes stored in Turso table `media_object_bytes` (BLOB).
- Queue bindings are not required for current end-user flows.
- Runtime code does not depend on Node filesystem APIs.

The current UI is server-rendered and form-based. CSP blocks script execution; adding a live browser editor requires a separately reviewed nonce/hash CSP and hydration policy.

## Database boundary

All database access is server-side through `packages/database/src/client.ts`. Foreign-key enforcement is explicitly enabled and verified for each connection. SQL statements are parameterized. Migration files live only in `packages/database/migrations/` and are checksum-verified.

The Worker receives only the runtime database token. CI/CLI receives the migration credential. The migration token is never bound to the Worker.

## Extension trust

- First-party executable features are compiled into the signed application release.
- Built-in catalog entries register first-party modules per site.
- Third-party ZIP packages are restricted to JSON block schemas.
- Ed25519 package signatures and SHA-256 package digests are verified before storage.
- No JavaScript, TypeScript, PHP, WebAssembly, HTML or arbitrary script execution is accepted from uploaded packages.
- External executable extensions are not part of 1.2.0.

## Page Builder

A page stores a versioned `PageDocument` with up to 100 validated blocks. Rendering uses React components and never injects raw HTML. Link destinations are restricted to relative same-site paths or HTTPS URLs without credentials. Image references must resolve to active, public assets belonging to the same site.

The current builder is a server-rendered block editor with add/edit/reorder/remove/save/preview actions. It is not drag-and-drop.

## Media

Media object keys include the site ID and asset UUID, and the bytes live in the Turso table `media_object_bytes` keyed by the same object key. Database metadata records owner, MIME type, size, SHA-256, visibility and status. Private objects require an authorized session. Media bytes are never served directly from an untrusted external URL. SVG and executable content are rejected.

## Commerce

Prices are stored as currency minor units. Server code recalculates prices at checkout; browser-supplied totals are ignored. The cart cookie is HMAC-signed and site-bound. Order access uses a separate HttpOnly host-only cookie. Order rows contain immutable product/price snapshots. Database triggers enforce payment and status transitions and decrement finite stock once when payment is confirmed.

Payment methods are manual and COD. No online gateway is integrated in this release. Stock is not reserved when an unpaid order is created; it is checked and deducted when the administrator confirms payment. Administrators must verify external/manual payment before marking an order paid.

## Product identity

`Dr.Hamid` is compiled into Core and fixed by database constraints on the installation identity. Normal product settings, theme packages, extensions and APIs expose no mutation path. This protects against normal CMS-level changes, not an owner who replaces the entire Worker.

## Release status

Automated tests and static checks exist. The artifact-generation environment did not complete dependency installation; therefore typecheck, production build, live Turso integration, Cloudflare deployment and independent penetration testing remain unverified until CI runs in a network-enabled GitHub environment.
