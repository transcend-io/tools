---
'@transcend-io/sdk': minor
---

Inventory push and pull now handle `web-auditor-tests`: push syncs entries that carry a `schedule` block to Web Auditor schedules, matched by title (unscheduled entries sync nothing, duplicate titles are rejected, and schedules missing from the file are never deleted), and pull writes titled schedules back to `transcend.yml` (untitled schedules are skipped). If you do not add a `web-auditor-tests` section, nothing changes.
