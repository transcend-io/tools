---
'@transcend-io/preference-upload-core': minor
'@transcend-io/sdk': major
'@transcend-io/cli': patch
---

Added shared preference CSV row mapping (`mapPreferenceRowToUpdate`), cell resolution, ISO date normalization, and row validation to `@transcend-io/preference-upload-core`.

Row mapping and validation now share one set of rules. Cells trim before mapping. Blank and null-like values count as no value. Values with no mapping entry are rejected, including option slugs with no entry. Birth dates must be real calendar dates. Timestamps must be ISO dates, and blank timestamp cells fall back to the import creation time. Two columns that disagree on a purpose enabled value, or on one topic's value, fail the row instead of the last column winning. Columns for the same multi-select topic merge into one entry. Identifier values are trimmed and stored without null-like text, identifiers-only columns never map as purposes, and a row with no surviving identifiers fails instead of producing a keyless update. Error messages name the column and purpose and never include cell or row values.

`getPreferenceUpdatesFromRow`, `getPreferenceIdentifiersFromRow`, and `getPreferenceMetadataFromRow` keep their signatures and now follow the same rules. Their error messages changed, and purposes with no surviving preferences no longer carry an empty `preferences` list. In `@transcend-io/sdk`, `buildPendingUpdates` now uses the shared mapper, so the rules above apply there too.

Migration: these exports are no longer available from `@transcend-io/sdk`: `validatePreferenceCsvRowsAgainstConfig`, `looksNull`, `PreferenceTopicLike`, `PreferenceImportValidationIssue`, `PreferenceImportValidationIssueCode`, `PreferenceImportValidationResult`, `isIsoDateOrDateTime`, `PreferenceImportConfig`, and `decodePreferenceImportConfig`. Import them from `@transcend-io/preference-upload-core` instead; `validatePreferenceCsvRowsAgainstConfig` keeps the same calling convention, with stricter rules. Issue row numbers also changed: header issues now use row 1 (was 0) and the first data row is row 2 (was 1), so code that matches issues to file lines by row number will be off by one until it adjusts. If validation starts rejecting rows that used to pass only because a cell already matched an option slug, add a mapping entry for that value in the import config. If code matched on the old error message text, match on the column and purpose names instead.
