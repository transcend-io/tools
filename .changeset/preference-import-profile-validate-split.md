---
'@transcend-io/sdk': minor
---

Added pure preference CSV helpers for managed imports: a `PreferenceImportConfig` codec with a decode helper, `profilePreferenceCsvRows` for headers, distinct values, and value shapes, `validatePreferenceCsvRowsAgainstConfig` for config checks that never expose identifier cell text, and `splitPreferenceCsvIntoParts` for row-aligned parts that each carry the header row. Also moved the `PreferenceTopic` type from `fetchAllPreferenceTopics` into the preference-management `types` module; it keeps the same shape and is still exported from the package root, with no behavior change.
