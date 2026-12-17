---
'@transcend-io/mcp': patch
'@transcend-io/mcp-server-base': patch
---

Add `TRANSCEND_MCP_NO_BROWSER=1` to log the OAuth sign-in URL instead of opening a browser. The MCP test config sets it, so tests no longer open real browser tabs.
