# @transcend-io/preference-upload-core

## 0.1.1

### Patch Changes

- 71c5329: Flag rows where two columns disagree on a preference topic value, and where one cell maps to multiple values for a single-select topic, with the restored `conflicting-value` issue code. Validation now rejects these at upload instead of leaving the mapper to throw at processing time. Also stop reporting `missing-purpose-enabled` when a mapped choice trims to empty, matching the mapper, which drops blank choices.

## 0.1.0

### Minor Changes

- 7c626d2: The pure preference CSV row-mapping helpers, codecs, and types now live in the new `@transcend-io/preference-upload-core` package instead of `@transcend-io/sdk`, so other services can import them directly instead of copying them.

  **Breaking change:** `@transcend-io/sdk` no longer exports the moved helpers, codecs, and types (including `buildConsentChunks`, `getPreferenceUpdatesFromRow`, `FileFormatState`, `PreferenceTopic`, `PreferenceTopicSyncInput`, and `PurposeInput`). Import them from `@transcend-io/preference-upload-core` instead — for example, change `import { buildConsentChunks } from '@transcend-io/sdk'` to `import { buildConsentChunks } from '@transcend-io/preference-upload-core'` and add `@transcend-io/preference-upload-core` as a dependency. The CLI now imports the helpers from the new package directly; its commands are unchanged.

- f9beae3: Added shared preference CSV row mapping (`mapPreferenceRowToUpdate`), cell resolution, ISO date normalization, and row validation to `@transcend-io/preference-upload-core`.

  Row mapping and validation now share one set of rules. Cells trim before mapping. Blank and null-like values count as no value. Values with no mapping entry are rejected, including option slugs with no entry. Birth dates must be real calendar dates. Timestamps must be ISO dates, and blank timestamp cells fall back to the import creation time. Timestamps with no offset are now read as UTC instead of the host timezone (for example, `2026-01-15T10:00:00` on a machine in New York now uploads five hours earlier than before), so check offset-less cells before upgrading. Two columns that disagree on a purpose enabled value, or on one topic's value, fail the row instead of the last column winning. Columns for the same multi-select topic merge into one entry. Identifier values are trimmed and stored without null-like text, identifiers-only columns never map as purposes, and a row with no surviving identifiers fails instead of producing a keyless update. Error messages name the column and purpose and never include cell or row values.

  `getPreferenceUpdatesFromRow` keeps its signature and now follows the same rules. `getPreferenceIdentifiersFromRow` and `getPreferenceMetadataFromRow` are removed; use `mapPreferenceRowToUpdate` instead, which extracts identifiers and metadata from the row as part of mapping. Their error messages changed, and purposes with no surviving preferences no longer carry an empty `preferences` list. In `@transcend-io/sdk`, `buildPendingUpdates` now uses the shared mapper, so the rules above apply there too.

  Migration: these exports are no longer available from `@transcend-io/sdk`: `validatePreferenceCsvRowsAgainstConfig`, `looksNull`, `PreferenceTopicLike`, `PreferenceImportValidationIssue`, `PreferenceImportValidationIssueCode`, `PreferenceImportValidationResult`, `isIsoDateOrDateTime`, `PreferenceImportConfig`, and `decodePreferenceImportConfig`. Import them from `@transcend-io/preference-upload-core` instead; `validatePreferenceCsvRowsAgainstConfig` keeps the same calling convention, with stricter rules. Issue row numbers also changed: header issues now use row 1 (was 0) and the first data row is row 2 (was 1), so code that matches issues to file lines by row number will be off by one until it adjusts. If validation starts rejecting rows that used to pass only because a cell already matched an option slug, add a mapping entry for that value in the import config. If code matched on the old error message text, match on the column and purpose names instead.
