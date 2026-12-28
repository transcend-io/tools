---
'@transcend-io/preference-upload-core': patch
---

Flag rows where two columns disagree on a preference topic value, and where one cell maps to multiple values for a single-select topic, with the restored `conflicting-value` issue code. Validation now rejects these at upload instead of leaving the mapper to throw at processing time. Also stop reporting `missing-purpose-enabled` when a mapped choice trims to empty, matching the mapper, which drops blank choices.
