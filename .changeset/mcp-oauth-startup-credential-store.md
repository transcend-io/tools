---
'@transcend-io/mcp-server-base': patch
---

MCP OAuth mode now rejects an invalid `TRANSCEND_MCP_CREDENTIAL_STORE` value at startup instead of on the first tool call.