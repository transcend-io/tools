---
'@transcend-io/cli': minor
'@transcend-io/sdk': minor
'@transcend-io/privacy-types': minor
---

Set airgap.js load options per regional experience in `transcend.yml`. Add a `loadOptions` map under any entry in `consent-manager.experiences`, and `transcend inventory push` applies those load options only when that experience matches. `transcend inventory pull` writes them back.

```yml
consent-manager:
  experiences:
    - name: GDPR
      loadOptions:
        privacyPolicy: https://example.com/eu-privacy-policy
```

Any load option name is accepted, and values are strings. Push prints a warning when a load option is not recognized, or when airgap.js reads it before it detects the experience and so ignores the per-experience value. Leaving `loadOptions` out keeps what is already set, and `loadOptions: {}` clears it.
