---
'@transcend-io/mcp': patch
'@transcend-io/mcp-server-base': minor
'@transcend-io/mcp-server-config': minor
'@transcend-io/mcp-server-consent': minor
---

Add MCP write guards to the config and consent servers. `TRANSCEND_MCP_READ_ONLY=true` makes write tools refuse to run while read tools keep working, and `TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI` pins writes to one organization by resolving the authenticated organization before a write runs and refusing on a mismatch.
