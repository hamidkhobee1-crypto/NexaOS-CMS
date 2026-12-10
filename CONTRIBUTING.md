# Contributing to NexaOS

NexaOS is proprietary software owned by the rights holder. Contribution access is granted only by the repository owner.

## Required checks

Before proposing a change:

```bash
npm run typecheck
npm test
npm run security:check
npm run build
```

## Protected areas

Changes to `packages/core`, `packages/security`, `packages/database`, `workers`, database migrations, product identity, and deployment workflows require explicit owner review.

## Development rules

- Follow the architecture and security documents.
- Keep public contracts backward-compatible unless a versioned breaking change is approved.
- Add tests for both allowed and denied paths.
- Never commit `.env`, `.dev.vars`, tokens, session values, database exports, or customer data.
- Never alter an applied migration; add a new migration.
- Do not add arbitrary code execution to extensions.
- Do not weaken password or session controls to work around plan limits.
