---
'@transcend-io/sdk': patch
---

Add the Web Auditor building blocks inside the SDK: the GraphQL documents for schedules (query, create, update) and runs (run, poll, findings), the input builders that apply the codec defaults and convert assertions to the server shape, and a pure assertion evaluator that checks failing findings against a test's rules (max severity, forbidden finding classes, max failed findings). Inventory push and pull do not use these yet; the next change in this stack wires them into `web-auditor-tests` sync.
