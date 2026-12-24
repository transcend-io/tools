---
'@transcend-io/privacy-types': patch
'@transcend-io/mcp': patch
---

Clarify that `AuditTrailProductScopeId` values are dashboard and MCP audit tool product values. The GraphQL `productScopes` filter has not landed on staging yet, so there is no matching GraphQL enum in the committed schema. No runtime change.
