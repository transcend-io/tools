---
'@transcend-io/cli': minor
'@transcend-io/sdk': minor
'@transcend-io/privacy-types': minor
'@transcend-io/mcp-server-config': patch
'@transcend-io/mcp': patch
---

Add `web-auditor-tests` to `transcend.yml`: each entry defines a Web Auditor scan of a URL with optional pass or fail assertions. Push syncs entries that carry a `schedule` block to Web Auditor schedules, matched by title. Pull writes titled schedules back to the file. The new `transcend auditor test` command runs tests on demand, checks their assertions against the failing findings, and exits non-zero when any test fails or errors, so CI can gate on audit results. The generic MCP config pull and push tools cover this section (wording only).
