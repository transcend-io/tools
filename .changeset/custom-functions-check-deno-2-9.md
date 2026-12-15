---
"@transcend-io/cli": patch
---

Fix `transcend custom-functions check` on Deno 2.9. The Exports check now reads Deno 2.9 documentation output, so it no longer reports a missing default export. The Lint check now allows inline `npm:` and `jsr:` imports, which Custom Functions need because import maps are not deployed.
