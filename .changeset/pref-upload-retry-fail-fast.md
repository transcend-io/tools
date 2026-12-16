---
'@transcend-io/sdk': patch
'@transcend-io/cli': patch
---

Preference uploads now retry 503 responses in place, honor `--rateLimitRetryDelay`, and fail the whole batch on 401/403 (for example when Preference Store onboarding is not complete) instead of splitting it into single-record requests.
