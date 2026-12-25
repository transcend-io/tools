---
'@transcend-io/sdk': minor
'@transcend-io/privacy-types': minor
---

Web Auditor tests in `transcend.yml` support `consent-site-checks` and `location` (US-CA or IE) on push, pull, and `transcend auditor test`. Seven new finding classes are available in assertions. The CLI warns when a test forbids site-check-only classes without `consent-site-checks: true`.

Deploy after the main backend exposes `consentSiteChecks` and `emulatedLocation` on auditor runs and schedules.