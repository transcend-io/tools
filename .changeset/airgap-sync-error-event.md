---
'@transcend-io/airgap.js-types': minor
---

Add types for the new `consent-sync-error` airgap.js event. airgap.js will fire it when it cannot save consent to your sync endpoint. `airgap.addEventListener('consent-sync-error', ...)` gives a typed `detail` with the failure reason, HTTP status, the consent that failed to save, the attempt number, and whether retries are exhausted.
