---
'@transcend-io/preference-upload-core': minor
'@transcend-io/sdk': major
'@transcend-io/cli': patch
---

Added shared preference CSV cell resolution, ISO date normalization, and row validation to `@transcend-io/preference-upload-core`. Validation now trims cells before mapping, treats null-like values as no value, rejects values with no mapping entry (including option slugs that have no entry), caps stored issue messages, and reports issues for preference values on a row whose purpose has no enabled value, for conflicting enabled values for one purpose, and for invalid birth dates.

Migration: these exports are no longer available from `@transcend-io/sdk`: `validatePreferenceCsvRowsAgainstConfig`, `looksNull`, `PreferenceTopicLike`, `PreferenceImportValidationIssue`, `PreferenceImportValidationIssueCode`, `PreferenceImportValidationResult`, `isIsoDateOrDateTime`, `PreferenceImportConfig`, and `decodePreferenceImportConfig`. Import them from `@transcend-io/preference-upload-core` instead; `validatePreferenceCsvRowsAgainstConfig` keeps the same calling convention, with stricter rules. Issue row numbers also changed: header issues now use row 1 (was 0) and the first data row is row 2 (was 1), so code that matches issues to file lines by row number will be off by one until it adjusts. If validation starts rejecting rows that used to pass only because a cell already matched an option slug, add a mapping entry for that value in the import config.
