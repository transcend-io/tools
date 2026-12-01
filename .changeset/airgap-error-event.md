---
"@transcend-io/airgap.js-types": minor
---

Replace the dedicated `consent-sync-error` event with a general `error` event. Listeners read `detail.type` from the new `AirgapError` enum (`AirgapError.Sync` for failed consent writes). Migrate with `airgap.addEventListener('error', ({ detail }) => { if (detail.type !== 'sync') return; ... })`.
