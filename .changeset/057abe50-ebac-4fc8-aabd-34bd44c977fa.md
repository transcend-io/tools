---
'@transcend-io/cli': patch
'@transcend-io/sdk': minor
---

Fix `transcend admin generate-api-keys` failing or using the wrong organization when you generate keys across several organizations. The command now uses a new session for each organization. `assumeRole` in the SDK now returns the cookie to use after the role change.
