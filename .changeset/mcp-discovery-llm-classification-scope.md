---
'@transcend-io/sdk': minor
'@transcend-io/mcp-server-discovery': patch
'@transcend-io/mcp': patch
---

The Discovery MCP server and the unified MCP server now request the `ExecuteLLMClassification` OAuth scope, so `discovery_classify_text` and `discovery_ner_extract` keep working when multi-tenant Sombra requires that scope for LLM classification. Existing OAuth users must sign in again to receive the scope, and the signed-in user must hold the Execute LLM Classification permission.
