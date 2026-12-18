---
'@transcend-io/sdk': patch
---

Moved the `PreferenceTopic` type in `@transcend-io/sdk` from `fetchAllPreferenceTopics` into the preference-management `types` module, alongside the other types it is used with. No behavior or API change: the type keeps the same shape and is still exported from the package root.
