---
'@transcend-io/privacy-types': patch
'@transcend-io/cli': patch
---

Add `ConsentDeployWebhookFailed` to the `ActionItemCode` enum so failing Consent Manager deploy webhooks can surface as action items. Regenerate the CLI `transcend.yml` JSON schema so the new code is reflected.