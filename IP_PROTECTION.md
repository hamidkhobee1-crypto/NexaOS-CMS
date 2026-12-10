# Intellectual Property Protection

- Keep the owner source repository private.
- Do not publish source maps or internal source archives in public release assets.
- Separate the vendor source repository from customer deployment repositories.
- Preserve the canonical creator attribution `Dr.Hamid` in the core product identity.
- Keep signing private keys outside source control and production Worker bindings.
- Record release version, build digest, dependency inventory, and provenance.
- Publish only artifacts intended for the customer's deployment model.

The current ZIP contains source code for the project owner to store in a private GitHub repository. It does not contain a complete vendor release-signing service or a binary-only customer distribution pipeline. A customer who receives source or controls their own Worker can inspect and modify it. Minification or hiding UI controls is not a security boundary.
