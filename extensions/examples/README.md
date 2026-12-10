# Declarative Extension Example

`sample-notice/` is a source example for a JSON-only block extension. To create a package, ZIP the contents of that directory so `manifest.json` is at the ZIP root and `blocks/notice.json` is under `blocks/`. The package must then be signed with the vendor's trusted Ed25519 key using `npm run package:extension:sign -- path/to/source.zip`.

Never include executable JavaScript, TypeScript, HTML, SVG, WebAssembly or arbitrary files. The installer rejects content outside the strict package allowlist.
