---
'@transcend-io/cli': minor
---

Add `transcend inventory pull-consent-sites`. It pulls only `consentSites` into an existing `transcend.yml`, keeps repo labels, unions hosts into `consent-manager.domains`, preserves `<<parameters...>>` tokens, and schema-checks the result before writing. An optional `--overlayFile` carries `teams`, `owners`, and `attributes` forward for hosts still in the file, for scheduled pulls that rebase an open bot pull request.
