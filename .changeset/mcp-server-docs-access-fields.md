---
'@transcend-io/mcp-server-docs': minor
'@transcend-io/mcp': minor
---

`docs_list` rows now include an `access` field (`public` or `signedIn`) when docs.transcend.io marks a page. When a page needs sign-in, `docs_fetch` returns the public preview and explains how to sign in. Search uses a separate index for each sign-in, so gated article text never shows up in results for a caller without access. The `@transcend-io/mcp` server instructions tell agents how to use these fields.
