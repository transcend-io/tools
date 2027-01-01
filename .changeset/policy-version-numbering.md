---
"@transcend-io/cli": minor
"@transcend-io/mcp-server-policy": minor
---

Policy publish no longer sends a `{bundleName}-yyyy-mm-dd-hh-mm-ss` timestamp
version label by default. The server assigns the next `vN` label per bundle,
so `--version` is now optional on `transcend policy publish` and the MCP
`policy_publish` tool. Explicit labels (such as a commit SHA) still work, but
the reserved `v{digits}` shape is rejected by the server.

`activate` and `download` now resolve `--version=vN` by the server-assigned
version number (via `filter[versionNumber]`), which also matches versions
uploaded with custom labels. Version listings and summaries show
`versionNumber`.

Requires a Transcend backend that assigns version numbers; older backends
reject uploads without a version label.
