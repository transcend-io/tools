---
'@transcend-io/privacy-types': minor
'@transcend-io/sdk': minor
'@transcend-io/cli': patch
'@transcend-io/mcp-server-config': patch
'@transcend-io/mcp': patch
---

Add the `web-auditor-tests` section to the `transcend.yml` file format: each entry defines a Web Auditor scan of a URL with optional pass or fail assertions. This adds the shared auditor enums, the file codecs, and the inventory resource registration (with refreshed JSON schema and CLI docs). Syncing these entries with Web Auditor schedules and running them on demand follow in the next change in this stack. The generic MCP config tools pick up the new section name; the `config_push` description is shortened to keep the tool list within its size budget (wording only). If you do not add a `web-auditor-tests` section, nothing changes.
