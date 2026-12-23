---
"@transcend-io/privacy-types": major
"@transcend-io/mcp-server-admin": minor
"@transcend-io/mcp": patch
---

Use the API values (`DATA_INVENTORY`, `CONSENT`, ...) for `AuditTrailProductScopeId` instead of slug IDs, and remove the slug-to-GraphQL transform helpers. `admin_list_audit_events` now accepts and sends those values directly, and dashboard URLs use them too. Audit transaction actor and channel fields now use proper enums (`AuditTransactionActorType`, `AuditTransactionChannel`) with unchanged values.
