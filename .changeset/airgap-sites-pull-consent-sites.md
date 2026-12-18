---
'@transcend-io/cli': minor
---

Extend `transcend inventory pull --merge`: preserve `<<parameters...>>` tokens in the existing file and schema-check the merged result before writing, union pulled `consentSites` hosts into `consent-manager.domains` (ports stripped), and add `--overlayFile` to carry consent-site `teams`, `owners`, and `attributes` from a second file onto hosts still in the file. Empty overlay `teams`, `owners`, and `attributes` lists count as unset. This supports scheduled consent-site pulls that rebase an open bot pull request branch.
