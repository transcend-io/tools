---
'@transcend-io/mcp-server-base': minor
'@transcend-io/mcp': minor
---

Add a `send_feedback` tool to the unified Transcend MCP server. Agents can use it to report a tool that failed, returned wrong data, or was confusing, or a task that no tool covers. Feedback is saved to your Transcend organization for the MCP maintainers, so the tool requires a signed-in session. Sending feedback changes no other data.
