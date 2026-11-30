---
'@transcend-io/mcp-server-docs': minor
---

The Docs MCP server signs requests to docs.transcend.io when you pass a bearer token or set `TRANSCEND_DOCS_TOKEN`, uses separate caches per auth tier so signed-in content never leaks across callers, and surfaces each article's access level and preview status from the docs site.