---
"@transcend-io/mcp-server-base": patch
"@transcend-io/sdk": minor
---

Grant the DSR MCP server the `RequestApproval` OAuth scope so `dsr_cancel` can find unassigned requests such as those created by `dsr_submit`. Existing OAuth users must sign in again to receive the scope. GraphQL errors that report a missing resource now return the `NOT_FOUND` error code instead of `API_ERROR`.
