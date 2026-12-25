---
'@transcend-io/mcp-server-config': minor
'@transcend-io/mcp': patch
---

Add a `merge` input to the `config_pull` MCP tool, matching `transcend inventory pull --merge`. A merge keeps sections that were not pulled, keeps rows that only exist in the file and returns them in `unmatchedRows`, adds new rows, and never overwrites owners, teams, attributes, or description already in the file. `<<parameters...>>` tokens in the file are preserved and the merged result is schema-checked before writing. The merge reuses the SDK `mergePulledTranscendInput` helper.
