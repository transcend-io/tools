---
'@transcend-io/sdk': patch
'@transcend-io/cli': patch
---

Adds internal preference-upload worker pool modules and upload plan helpers for upcoming directory upload wiring (no new CLI commands in this release). Preference batch uploads also retry 503 responses in place, honor rate-limit retry delay, and fail the whole batch on 401/403 instead of splitting into single-record requests.