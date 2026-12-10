# NexaOS Intellectual Property Protection 1.2.0

- Keep the canonical vendor source repository private.
- Separate vendor source from customer deployment repositories.
- Distribute only customer-targeted release artifacts where the licensing model permits.
- Do not publish source maps, private keys or internal source archives in public assets.
- Keep Ed25519 release/extension signing keys outside source control and Worker bindings.
- Record release version, artifact digest, SBOM and provenance.
- Preserve `Dr.Hamid` as the compiled creator attribution and immutable installation identity.
- Restrict commercial SDK/distribution access through contractual licensing and release entitlements.

The current archive is the owner/source repository package. A fully automated binary-only vendor distribution service and cryptographically verifiable license entitlement service are not implemented. A customer who receives source or controls their deployed Worker can inspect and modify that code. Minification and hidden UI controls are not security boundaries. The `Dr.Hamid` product identity is protected from normal CMS-level mutation, not from replacement of the entire deployment.
