---
'@transcend-io/preference-upload-core': minor
'@transcend-io/sdk': patch
---

Extracted the pure preference row-mapping helpers from `@transcend-io/sdk` into the new `@transcend-io/preference-upload-core` package. The SDK re-exports every moved symbol, so existing imports keep working with no behavior change.
