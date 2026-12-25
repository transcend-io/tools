---
'@transcend-io/sdk': patch
---

Stop inventory push from resetting Web Auditor schedule start times when transcend.yml omits `start-at`, and clear stored schedule assertions when the test omits an assertions block.