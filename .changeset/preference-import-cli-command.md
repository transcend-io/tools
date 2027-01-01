---
'@transcend-io/cli': minor
---

Added `transcend consent import-preferences`: streams one preference CSV (up to 5 GiB), profiles the first 1,000 rows, validates every row against a local `PreferenceImportConfig` JSON file or a saved server config, uploads 5,000-row parts to Sombra, completes the import, and can poll status until it finishes. `--dryRun` profiles and validates only, with no network calls, and writes a JSON report.
