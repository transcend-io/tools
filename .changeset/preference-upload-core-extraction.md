---
'@transcend-io/preference-upload-core': minor
'@transcend-io/sdk': major
'@transcend-io/cli': patch
---

The pure preference CSV row-mapping helpers, codecs, and types now live in the new `@transcend-io/preference-upload-core` package instead of `@transcend-io/sdk`, so other services can import them directly instead of copying them.

**Breaking change:** `@transcend-io/sdk` no longer exports the moved helpers, codecs, and types (including `buildConsentChunks`, `getPreferenceUpdatesFromRow`, `FileFormatState`, `PreferenceTopic`, `PreferenceTopicSyncInput`, and `PurposeInput`). Import them from `@transcend-io/preference-upload-core` instead — for example, change `import { buildConsentChunks } from '@transcend-io/sdk'` to `import { buildConsentChunks } from '@transcend-io/preference-upload-core'` and add `@transcend-io/preference-upload-core` as a dependency. The CLI now imports the helpers from the new package directly; its commands are unchanged.
