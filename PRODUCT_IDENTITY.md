# NexaOS Product Identity 1.2.0

Canonical immutable product identity:

- Product: `NexaOS`
- Product ID: `nexaos`
- Creator: `Dr.Hamid`
- Display attribution: `Created by Dr.Hamid`
- Identity version: `1`

The canonical constant is `packages/core/src/identity.ts`. The installation database constrains `product_id` to `nexaos` and creator to exactly `Dr.Hamid`; database triggers prevent update and deletion of the installation identity record. Core UI and the public product identity endpoint read the compiled constant.

Normal product settings, roles, themes, modules, Declarative packages and public APIs provide no mutation path for the creator identity. There is no editable creator field.

This is tamper resistance within the application boundary, not absolute protection against the owner of the deployment infrastructure. A customer with full control of their Worker and deployment repository can replace the deployed program. That limitation is inherent to customer-owned independent deployment.
