---
'@transcend-io/sdk': minor
---

Added pure preference CSV helpers for managed imports: a `PreferenceImportConfig` codec with a decode helper, `profilePreferenceCsvRows` for headers, distinct values, and value shapes, `validatePreferenceCsvRowsAgainstConfig` for config checks that never expose identifier cell text, and `splitPreferenceCsvIntoParts` for row-aligned parts that each carry the header row.
