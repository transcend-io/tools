---
'@transcend-io/sdk': minor
'@transcend-io/cli': patch
---

Export `looksNull` from `@transcend-io/sdk` and use it in the CLI preference CSV parser. The parser deletes its own copy of the null values set. Behavior stays the same.
