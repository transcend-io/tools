---
'@transcend-io/sdk': minor
---

Inventory push and pull now handle `web-auditor-tests`: push syncs entries that carry a `schedule` block to Web Auditor schedules, matched by title (unscheduled entries sync nothing, and schedules missing from the file are never deleted), and pull writes titled schedules back to `transcend.yml`. The SDK also gains the run engine the `transcend auditor test` command uses: it starts a Web Auditor run, polls until it finishes, pages through failing findings, and checks them against each test's assertions. If you do not add a `web-auditor-tests` section, nothing changes.
