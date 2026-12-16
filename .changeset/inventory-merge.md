---
"@transcend-io/cli": minor
"@transcend-io/sdk": minor
---

Add `transcend inventory merge` to combine several transcend.yml files into one deployable file, failing with a per-row conflict report (for example, different tracking purposes for the same data flow or cookie) instead of silently overwriting. Add `--merge` to `transcend inventory pull` to sync pulled sections such as data flows and cookies into an existing file while keeping sections and rows that were not pulled.
