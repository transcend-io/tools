---
'@transcend-io/preference-upload-core': minor
'@transcend-io/sdk': major
'@transcend-io/cli': patch
---

Added shared preference CSV cell resolution, ISO date normalization, and row validation to `@transcend-io/preference-upload-core`. Validation now trims cells before mapping, treats null-like values as no value, rejects values with no mapping entry (including option slugs that have no entry), caps stored issue messages, and reports issues for preference values on a row whose purpose has no enabled value and for invalid birth dates.

Migration: `validatePreferenceCsvRows` and `looksNull` are no longer exported from `@transcend-io/sdk`. Import `validatePreferenceCsvRowsAgainstConfig` (same calling convention, stricter rules), `validatePreferenceImportRows`, or `looksNull` from `@transcend-io/preference-upload-core` instead. If validation starts rejecting rows that used to pass only because a cell already matched an option slug, add a mapping entry for that value in the import config.
