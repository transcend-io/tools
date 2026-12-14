---
'@transcend-io/mcp-server-base': minor
'@transcend-io/mcp': minor
---

Add a `send_feedback` tool to the unified Transcend MCP server. Agents can use it to report a tool that failed, returned wrong data, or was confusing, or a task that no tool covers. When signed in, feedback is saved to your Transcend organization for the MCP maintainers. When signed out, the server logs it instead. Sending feedback changes no other data.
