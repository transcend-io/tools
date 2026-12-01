---
'@transcend-io/mcp-server-base': minor
---

With `TRANSCEND_MCP_EXPERIMENTAL=1`, MCP OAuth asks for your consent in the host before opening the browser to sign in. When the host cannot show a sign-in prompt, the first tool call that needs auth returns an error that includes a sign-in link for you to click instead of opening the browser on its own.