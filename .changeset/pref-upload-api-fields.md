---
'@transcend-io/cli': patch
'@transcend-io/sdk': patch
---

Preference uploads can now stamp a `sourceSystem` label on every purpose (`--sourceSystem`), set `options.mergeRecordsOnConflict` (`--mergeRecordsOnConflict`), and map CSV columns to the record `locale` and `birthDate` during `configure-preference-upload`.
