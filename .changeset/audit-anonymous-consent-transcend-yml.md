---
'@transcend-io/cli': minor
'@transcend-io/sdk': minor
'@transcend-io/privacy-types': minor
'@transcend-io/mcp-server-consent': patch
'@transcend-io/mcp': patch
---

Add `auditAnonymousConsent` to the `consent-manager` block in `transcend.yml`. Push sends it through `updateLoadOptions`; pull returns the current setting. When on, airgap.js records each confirmed consent change for anonymous visitors. Turning it on requires the anonymous visitor consent history feature on the organization.
