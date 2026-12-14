---
'@transcend-io/sdk': patch
---

`getPreferencesForIdentifiers` now retries smaller batches when the preference store returns a validation error for a group, and skips individual identifiers that still fail. You can optionally pass a `name` on each identifier (for example `{ value: 'a@example.com', name: 'email' }`). The progress callback signature is unchanged.