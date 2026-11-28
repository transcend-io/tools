---
'@transcend-io/mcp-server-base': minor
---

Local MCP OAuth now reuses saved logins from the credential store and refreshes tokens when they expire, so repeat tool calls do not always open the browser.