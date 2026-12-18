---
'@transcend-io/sdk': minor
---

The SDK gains the Web Auditor run engine: it starts a Web Auditor run for a `web-auditor-tests` entry, polls until the run finishes or times out, pages through the failing findings, and checks them against the test's assertions, returning per-class/severity counts. The `transcend auditor test` CLI command that drives it lands in the layer above this one. If you do not add a `web-auditor-tests` section, nothing changes.
