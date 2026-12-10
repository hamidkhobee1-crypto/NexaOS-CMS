# Contributing to NexaOS

NexaOS is proprietary software owned by the rights holder. Contribution access is granted only by the repository owner. The product creator attribution must remain exactly `Dr.Hamid`.

## Required checks

```bash
npm run typecheck
npm test
npm run security:check
npm run build
python tests/verify_migrations.py
```

## Protected areas

Changes to `packages/core`, `packages/security`, `packages/database`, `packages/platform`, Worker entry points, database migrations, product identity, extension package verification and deployment workflows require explicit owner review.

## Development rules

- Follow `ARCHITECTURE.md`, `SECURITY.md` and `SECURE_DEVELOPMENT.md`.
- Preserve public contracts unless a versioned breaking change is approved.
- Add tests for allowed and denied paths, including race conditions.
- Never commit `.env`, `.dev.vars`, tokens, private keys, database exports, customer data or R2 object files.
- Never alter an applied migration; add a new migration.
- Never add arbitrary executable extensions or raw HTML rendering.
- Keep media, order and content access site-scoped.
- Do not weaken password/session controls to work around Worker plan limits.
- Do not report a feature as complete without routes/actions, persistence, authorization, validation and tests.
