---
'@transcend-io/cli': minor
---

Extend `transcend inventory pull --merge`: preserve `<<parameters...>>` tokens in the existing file and schema-check the merged result before writing, union pulled `consentSites` hosts into `consent-manager.domains` (ports stripped), and add `--overlayFile` to carry `teams`, `owners`, and `attributes` from a second file onto rows with the same identity in any section that has one. Empty overlay label lists count as unset. This supports scheduled pulls that rebase an open bot pull request branch.
