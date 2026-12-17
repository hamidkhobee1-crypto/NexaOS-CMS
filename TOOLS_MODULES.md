# NexaOS Tools Module (nexa.tools) 1.2.0

The first-party **Nexa Tools** module ships 19 free online utilities compiled into the official Worker release. Every tool runs **100% inside the visitor's browser** — files are never uploaded to the Worker, R2 or any third party. The only server interaction is an anonymous, site-scoped usage counter.

## Activation

1. Install `nexa.tools` from **Admin → Marketplace** (built-in first-party module).
2. Open **Admin → Tools** (`/admin/tools`) to toggle individual tools per site. Every tool is **enabled by default** once the module is active.
3. The public section becomes available at `/tools` and `/tools/<slug>` for every verified domain of the site.

Toggling the module off in the marketplace removes the whole section; disabling a single tool only hides that tool and returns 404 for its slug.

## Tool catalog

| Category | Tools |
|---|---|
| Image | image-compressor, image-converter, image-resizer, image-to-base64 |
| PDF | merge-pdf, split-pdf, images-to-pdf |
| Text | word-counter, case-converter, slug-generator, duplicate-line-remover |
| Calculators | percentage-calculator, compound-interest-calculator, bmi-calculator, unit-converter |
| SEO & Color | meta-tag-generator, color-converter, palette-generator, og-preview |

UI language follows the site locale (`fa-IR` or `en-US`).

## Security model

- **Content-Security-Policy**: the platform default ships `script-src 'none'` (zero client JavaScript). Only `/tools` and `/tools/*` responses use a scoped variant — `script-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:` — required for React hydration and canvas blob previews. Every other route, including `/admin/*` and `/api/*`, keeps the strict policy.
- **PDF processing** uses `pdf-lib` inside a lazily-loaded browser chunk (`await import("pdf-lib")` in the click handlers); the library is never part of the initial page weight and never runs server-side.
- **Usage endpoint** (`POST /api/tools/usage`) validates same-origin, caps the body at 200 bytes, validates the slug against the registry, resolves the site by verified host, checks module state and the per-tool toggle, then upserts `tool_usage_daily`. No cookies, emails, IPs or file data are stored.
- **Authorization**: `/admin/tools` requires an authenticated session with the `administrator` role, CSRF verification and writes an `audit_events` entry for every toggle.

## Data model (migration `0005_site_tool_modules.sql`)

- `site_tool_settings (site_id, tool_id, enabled, updated_by, updated_at)` — per-site overrides.
- `tool_usage_daily (site_id, tool_id, day, usage_count)` — anonymous daily counters.

Both tables cascade on site deletion and are covered by the SQLite integrity scenario in `tests/verify_migrations.py`.

## Reserved slugs

`tools` is a platform-reserved public path and should not be used as a page slug; static routes outrank the `:slug` page route in React Router's ranking.

## Implementation layout

```
packages/tools/src/registry.ts        tool metadata (server-safe, testable)
packages/tools/src/site-tools.ts      module state, toggles, usage queries
apps/web/app/tools-modules/           ToolMount + shared kit (*.client.tsx)
apps/web/app/tools-modules/modules/   19 client tool implementations (*.client.tsx)
apps/web/app/routes/tools.tsx         public index
apps/web/app/routes/tools-slug.tsx    public tool page
apps/web/app/routes/admin-tools.tsx   admin toggles
apps/web/app/routes/api-tools-usage.ts anonymous usage recording
```
