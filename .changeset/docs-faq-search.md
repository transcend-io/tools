---
'@transcend-io/mcp-server-docs': minor
'@transcend-io/mcp': minor
'@transcend-io/privacy-types': minor
---

Add `docs_faq_search`, which searches the published FAQ index at `https://docs.transcend.io/faqs.json` for short customer and prospect questions. Agents should call `docs_faq_search` first for common questions with short factual answers, then use `docs_list` and `docs_fetch` for depth. The umbrella server instructions point agents at the same order.

Also add `DocsFaqTopic` to `@transcend-io/privacy-types` so the docs app and this tool share one FAQ topic enum. The tool validates `product` and `topic` filters against the shared enums.
