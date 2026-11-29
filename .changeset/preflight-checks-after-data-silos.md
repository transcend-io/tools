---
'@transcend-io/sdk': patch
'@transcend-io/cli': patch
---

`transcend inventory push` now syncs preflight checks that reference a data silo (`data-silo-title`) after data silos. A Custom Function or database preflight check can now be pushed in the same file as the data silo it uses.
