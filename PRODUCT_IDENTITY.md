# NexaOS Product Identity

Canonical product identity:

- Product: `NexaOS`
- Product ID: `nexaos`
- Creator: `Dr.Hamid`
- Display attribution: `Created by Dr.Hamid`

The canonical constant is `packages/core/src/identity.ts`. The initial SQL schema also constrains the installation creator field to the exact string `Dr.Hamid`.

The identity is not editable through normal product settings, theme metadata, module permissions, or public APIs. It is included in core screens and the product information endpoint.

This mechanism protects against ordinary configuration-level removal. It cannot prevent a customer who has full control over the deployed Worker and deployment repository from replacing the software or altering its code. Absolute tamper-proof attribution conflicts with customer-owned independent deployment.
