---
"@transcend-io/mcp-server-admin": minor
"@transcend-io/sdk": minor
"@transcend-io/mcp": patch
---

Add `admin_list_audit_events` to the Admin MCP server. It lists configuration audit trail events grouped by transaction, with product, event type, actor, channel, date, and resource filters. Add the `viewAuditEvents` scope to the Admin server OAuth scopes in the SDK.
