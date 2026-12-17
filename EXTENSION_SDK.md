# NexaOS Extension SDK 1.2.0

## Supported model

NexaOS 1.2.0 supports two extension sources:

1. First-party modules compiled into the official Worker release and registered per site from the built-in catalog.
2. Third-party Declarative extensions uploaded as signed ZIP packages containing JSON block schemas only.

Arbitrary executable extensions are not supported. A ZIP package cannot add JavaScript, TypeScript, PHP, WebAssembly, HTML, remote scripts, server routes, database queries or network calls.

## Built-in module catalog

- `nexa.page-builder`
- `nexa.media-library`
- `nexa.commerce`
- `nexa.seo`
- `nexa.tools` — 19 free in-browser utilities (image, PDF, text, calculators, SEO/color) with per-site tool toggles; see TOOLS_MODULES.md

The catalog installs/activates the corresponding built-in feature for a site. It does not download or execute additional code.

## Declarative package format

```text
extension.zip
├── manifest.json
├── signature.json
└── blocks/
    └── notice.json
```

Example `manifest.json`:

```json
{
  "id": "acme-notice",
  "name": "Acme Notice Block",
  "version": "1.0.0",
  "description": "A declarative notice block for NexaOS pages.",
  "author": "Acme",
  "type": "declarative",
  "coreCompatibility": ">=1.0.0 <2.0.0",
  "permissions": ["blocks.register"],
  "capabilities": ["blocks"]
}
```

Example `blocks/notice.json`:

```json
{
  "version": 1,
  "title": "Notice",
  "fields": [
    { "name": "title", "label": "Title", "type": "text", "maxLength": 120, "defaultValue": "Important notice" },
    { "name": "body", "label": "Message", "type": "textarea", "maxLength": 1200, "defaultValue": "Enter a message." },
    { "name": "link", "label": "Link", "type": "url", "maxLength": 500, "defaultValue": "/" }
  ]
}
```

Supported field types are `text`, `textarea`, `url` and `image`. Image values must be media UUIDs; the Page Builder verifies that the asset is active, public and owned by the current site.

## Package constraints

- ZIP maximum: 2 MiB.
- Total decompressed data maximum: 4 MiB.
- Maximum 50 entries.
- Maximum individual file: 512 KiB.
- Maximum compression ratio: 100:1.
- JSON block schema path must match `blocks/<lowercase-name>.json`.
- No absolute paths, parent path segments, hidden paths, symlinks, encrypted entries or ZIP64.
- Package ID must be lowercase, 3–64 characters and cannot use the reserved `nexa-` prefix.
- Exactly one permission (`blocks.register`) and capability (`blocks`) are accepted.
- At least one block schema is required.

## Signing

Generate an Ed25519 key pair using the CLI script. The private key must be stored outside the repository and only in a protected offline/signing environment. Configure the matching raw public key and key ID as Worker secrets. Never upload the private key to GitHub Actions or Cloudflare.

```bash
npm run generate:extension-key -- /absolute/path/outside/repository/nexaos-extension-private.pem
NEXAOS_EXTENSION_SIGNING_KEY_FILE=/absolute/path/outside/repository/nexaos-extension-private.pem NEXAOS_EXTENSION_SIGNING_KEY_ID=<key-id> npm run package:extension:sign -- extension.zip
```

The key ID and public key printed by the script must match the Worker configuration. The signing script creates a new signed ZIP and refuses to overwrite an existing output path.

## Installation and updates

An administrator uploads a signed ZIP in Admin → Marketplace. The Worker validates archive structure, manifest, digest and Ed25519 signature before storing JSON schemas. A package update must have a strictly newer version. The module becomes available to the Page Builder after successful installation.

An update can make previous blocks unavailable if a schema is removed or renamed. The public renderer shows an explicit disabled-block notice rather than executing unknown content. Review compatibility with existing pages before publishing an update.

## Removal

A custom extension cannot be removed while a page document references its block type. Remove or replace those blocks first. First-party modules cannot be removed through the third-party removal action; they can be disabled where the feature permits it.

## Non-goals in 1.2.0

No remote central Marketplace registry, ratings, publisher accounts, automatic remote updates, arbitrary runtime code, template execution, CSS injection or general-purpose plugin API is included.
