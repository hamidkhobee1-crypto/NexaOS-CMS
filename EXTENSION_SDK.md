# NexaOS Extension SDK Contract

## Version 1 policy

The current executable extension model is first-party code compiled into the Worker. Third-party executable JavaScript/TypeScript is not dynamically loaded or evaluated.

The installable extension format planned for the next implementation phase is declarative. It may describe validated settings, blocks, translations, templates, and metadata. It may not contain executable JavaScript, PHP, shell scripts, SQL migrations, arbitrary URLs, or unrestricted network capabilities.

## Planned manifest contract

```json
{
  "id": "vendor.extension-id",
  "name": "Extension name",
  "version": "1.0.0",
  "packageType": "declarative",
  "coreCompatibility": ">=1.0.0 <2.0.0",
  "permissions": ["content.read"],
  "dependencies": [],
  "entry": "manifest.json"
}
```

This is a contract example only. A complete manifest validator, signature verifier, dependency resolver, quarantine process, and ZIP installer are not part of this release.

## Required future validation

- schema validation;
- package size, file-count, path-depth, and decompression limits;
- path traversal prevention;
- immutable package digest;
- signature verification against a trusted publisher key;
- permission review and least privilege;
- compatibility and dependency checks;
- staged installation and atomic activation;
- uninstall data-retention policy;
- rollback and audit events.
