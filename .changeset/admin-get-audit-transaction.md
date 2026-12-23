---
"@transcend-io/mcp-server-admin": minor
"@transcend-io/mcp": patch
---

Add `admin_get_audit_transaction` to the Admin MCP server. It returns the full before and after state for every event in one audit transaction, reusing the list tool shaping helpers with a larger per-value cap.
