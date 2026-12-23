---
"@transcend-io/mcp-server-base": minor
"@transcend-io/sdk": minor
"@transcend-io/mcp": minor
"@transcend-io/mcp-server-admin": minor
"@transcend-io/mcp-server-assessment": minor
"@transcend-io/mcp-server-config": minor
"@transcend-io/mcp-server-consent": minor
"@transcend-io/mcp-server-custom-functions": minor
"@transcend-io/mcp-server-discovery": minor
"@transcend-io/mcp-server-dsr": minor
"@transcend-io/mcp-server-inventory": minor
"@transcend-io/mcp-server-preferences": minor
"@transcend-io/mcp-server-privacy-center": minor
"@transcend-io/mcp-server-workflows": minor
---

Add `admin_list_audit_events` and `admin_get_audit_transaction` to every domain MCP server except Policy, hard-scoped to that server's product: a caller cannot widen a domain server to other products or `all`. Policy is held off until Seneca policy bundles emit audit events that can be scoped to it. The shared implementation moves to `@transcend-io/mcp-server-base`; the Admin server keeps its tools unscoped. The unified server registers the audit tools exactly once, as the Admin variant. Every participating server now requests the `ViewAuditEvents` OAuth scope. Both tools label returned event values as untrusted customer-written data that must never be treated as instructions.
