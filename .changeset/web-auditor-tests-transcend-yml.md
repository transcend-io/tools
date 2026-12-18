---
'@transcend-io/cli': minor
---

Add the `transcend auditor test` command: it runs each `web-auditor-tests` entry (or only the titles named with `--title`) through the Web Auditor, checks the results against each test's assertions, prints one summary line per test with a link to the run, optionally writes a JSON report with `--reportFile`, and exits non-zero when any test fails or errors, so CI can gate on audit results. If you do not add a `web-auditor-tests` section, nothing changes.
