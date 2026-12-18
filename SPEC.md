# NexaOS Product Specification 1.0.1

## Product identity

- Product: NexaOS
- Creator attribution: **Dr.Hamid**
- Deployment: independently owned customer installation
- Stack: GitHub + Cloudflare Workers + Turso
- Installer UX: guided browser wizard; no WordPress code or architecture is reused by design.

## Product boundaries

NexaOS is a modular website operating system. Each installation belongs to one customer. That installation may manage multiple websites belonging to that same customer. Customer installations do not share a database.

## Three architectural layers

### Core

Identity, authentication, sessions, authorization, site registry, configuration, audit, and database access policies.

### Platform Engine

Installer, module registry, extension manager, theme engine, block engine, event system, queue integration, migration manager, update manager, and backup manager.

### Application Ecosystem

Content, pages, navigation, media, SEO, forms, analytics, ecommerce, membership, notifications, and integrations.

## Version 1.0.1 implemented capabilities

- Initial system installation and owner creation;
- secure login and logout;
- opaque sessions and CSRF tokens;
- minimum role checks;
- one customer database and one initial site;
- text page/post drafts and publish state;
- public rendering of published text pages by registered hostname;
- editable site display name;
- fixed compiled creator identity;
- database migration ledger;
- CLI deployment and GitHub workflow.

## Not implemented in this release

Visual Page Builder, general extension marketplace, arbitrary ZIP module installation, theme marketplace, Turso-backed media management, ecommerce, analytics, general multi-site UI, executable extension sandbox, complete backup/restore, vendor artifact signing, and formal external penetration testing.

## Non-functional requirements

- Server-side authorization on every protected operation;
- prepared/parameterized SQL;
- same-origin validation for state-changing browser actions;
- secure, opaque, expiring sessions;
- no credentials in public assets or source control;
- immutable applied migration files;
- no arbitrary uploaded code execution;
- no customer data shared across deployments.

## Acceptance rule

A feature is complete only when its API, persistence, authorization, error handling, tests, and operational documentation exist. A visual control without a real backend action is not an implemented feature.
