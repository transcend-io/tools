# @transcend-io/mcp-server-custom-functions

## 0.6.1

### Patch Changes

- Updated dependencies [7c626d2]
- Updated dependencies [f9beae3]
  - @transcend-io/sdk@5.0.0
  - @transcend-io/mcp-server-base@5.1.1

## 0.6.0

### Minor Changes

- 5520fd8: Add `admin_list_audit_events` and `admin_get_audit_transaction` to every domain MCP server except Policy, hard-scoped to that server's product: a caller cannot widen a domain server to other products or `all`. Policy is held off until Seneca policy bundles emit audit events that can be scoped to it. The shared implementation moves to `@transcend-io/mcp-server-base`; the Admin server keeps its tools unscoped. The unified server registers the audit tools exactly once, as the Admin variant. Every participating server now requests the `ViewAuditEvents` OAuth scope. Both tools label returned event values as untrusted customer-written data that must never be treated as instructions.

### Patch Changes

- Updated dependencies [5520fd8]
  - @transcend-io/mcp-server-base@5.1.0
  - @transcend-io/sdk@4.12.0

## 0.5.4

### Patch Changes

- Updated dependencies [b6a9a33]
  - @transcend-io/privacy-types@8.0.0
  - @transcend-io/mcp-server-base@5.0.4
  - @transcend-io/sdk@4.11.1

## 0.5.3

### Patch Changes

- Updated dependencies [303711b]
- Updated dependencies [c948bd7]
  - @transcend-io/privacy-types@7.10.0
  - @transcend-io/mcp-server-base@5.0.0

## 0.5.2

### Patch Changes

- @transcend-io/mcp-server-base@4.0.0

## 0.5.1

### Patch Changes

- Updated dependencies [c9c3057]
  - @transcend-io/sdk@4.0.0
  - @transcend-io/privacy-types@7.8.0
  - @transcend-io/mcp-server-base@3.9.1

## 0.5.0

### Minor Changes

- 11136a9: When you run an MCP server with public HTTP mode (`--public-url` or `TRANSCEND_MCP_PUBLIC_URL`), the CLI now enforces multi-tenant Sombra only. Self-hosted Sombra organizations are refused so the hosted endpoint does not read data behind a customer-managed Sombra.

### Patch Changes

- 2eb3a57: Public hosted mode of the MCP HTTP transport (`TRANSCEND_MCP_PUBLIC_URL`) now accepts verified OAuth access tokens only. The server checks each `Authorization: Bearer` token with the authorization server (OAuth 2.0 Token Introspection) and requires the token to be active, unexpired, and issued for this server. API keys and session cookies are not accepted in this mode.
  - Set `TRANSCEND_MCP_INTROSPECTION_CLIENT_ID` and `TRANSCEND_MCP_INTROSPECTION_CLIENT_SECRET` when you set a public URL. The server does not start without them.
  - A missing or invalid token gets `401` with a `WWW-Authenticate` challenge. If the authorization server cannot be reached, the request gets `503`.
  - Sombra-backed tools run only for organizations on the multi-tenant Sombra. Organizations that self-host Sombra get an error that points them to the locally installed server (`npx @transcend-io/mcp`).

  Nothing changes when no public URL is set.

- Updated dependencies [ba3f495]
- Updated dependencies [793e0b7]
- Updated dependencies [2eb3a57]
- Updated dependencies [564d964]
- Updated dependencies [a4c1caa]
- Updated dependencies [2093f0e]
  - @transcend-io/mcp-server-base@3.6.0

## 0.4.0

### Minor Changes

- 94c3666: Add the MCP `openWorldHint` tool annotation. `defineTool` defaults it to `false`, and every tool now sets it explicitly (`true` for tools that email data subjects or assignees, trigger downstream integrations, run user code, or read external documentation).

### Patch Changes

- Updated dependencies [adf2a3e]
- Updated dependencies [281045c]
- Updated dependencies [d9e212f]
- Updated dependencies [94c3666]
- Updated dependencies [792e187]
  - @transcend-io/mcp-server-base@3.4.0
  - @transcend-io/privacy-types@7.5.0
  - @transcend-io/sdk@3.8.2

## 0.3.6

### Patch Changes

- 87ce10b: Add `McpToolErrorCode` to privacy-types as the canonical MCP tool failure codes (seven values). MCP packages import it from privacy-types directly (not re-exported through mcp-server-base). The former `ErrorCode` enum on mcp-server-base is removed.
- Updated dependencies [87ce10b]
  - @transcend-io/privacy-types@7.2.0
  - @transcend-io/mcp-server-base@3.2.1

## 0.3.5

### Patch Changes

- 5110643: Centralized MCP OAuth scope lists in the SDK so OAuth clients and servers can pin scopes by server type. Domain MCP packages no longer export per-server `*_OAUTH_SCOPES` constants; import `getMcpServerOAuthScopes` from `@transcend-io/sdk` instead.
- Updated dependencies [2ec345c]
- Updated dependencies [23bdda1]
- Updated dependencies [f4c51c9]
- Updated dependencies [5110643]
- Updated dependencies [f70a436]
- Updated dependencies [0c71caf]
- Updated dependencies [460eb96]
- Updated dependencies [353a73d]
- Updated dependencies [6eb83b5]
- Updated dependencies [8bd784e]
- Updated dependencies [faada80]
- Updated dependencies [3214d5b]
- Updated dependencies [ef4a7ba]
  - @transcend-io/sdk@3.4.0
  - @transcend-io/mcp-server-base@3.2.0
  - @transcend-io/privacy-types@7.1.2

## 0.3.4

### Patch Changes

- Updated dependencies [fb660b4]
- Updated dependencies [581b1a9]
- Updated dependencies [7f568ab]
  - @transcend-io/privacy-types@7.0.0
  - @transcend-io/mcp-server-base@3.1.0

## 0.3.3

### Patch Changes

- @transcend-io/mcp-server-base@3.0.0

## 0.3.2

### Patch Changes

- d166b89: Update Zod to a security-fixed release across the MCP packages.
- Updated dependencies [d166b89]
  - @transcend-io/mcp-server-base@2.5.7

## 0.3.1

### Patch Changes

- 6dc6471: Drop `INACTIVE` from `CustomFunctionLifecycleState` to match staging (version-level `INACTIVE` is unchanged).
- 32695c0: Fix `tools/list` failing when a host installs a different Zod copy than the MCP SDK (common with pnpm). Tool input schemas are now converted with the server’s own Zod and handed to the SDK as plain JSON Schema.

  Domain `mcp-server-*` packages now declare `zod` and `@modelcontextprotocol/sdk` as peer dependencies; `@transcend-io/mcp` still installs them for you. If you depend on a domain package alone, ensure those peers are present (npm/pnpm usually install them automatically).

  Prefer the published `transcend-mcp` binary over pointing clients at `dist/cli.mjs`.

- Updated dependencies [6dc6471]
- Updated dependencies [32695c0]
  - @transcend-io/privacy-types@6.6.2
  - @transcend-io/mcp-server-base@2.5.6

## 0.3.0

### Minor Changes

- 8c88bad: Custom Function MCP tools now follow a clearer save → test → promote flow. `custom_functions_upsert` saves code and runtime settings as a draft; run `custom_functions_test_run` with `{ id }`, then `custom_functions_promote_version` to go live.

  Environment variables use `environmentVariables` with `key`, `isSecret`, and optional `value` for **plain** variables only. Never pass secret values through MCP — users set secrets in the Admin Dashboard. `custom_functions_get_code` returns `settings` and `environmentVariables` (with `isSet`) and never echoes secret values.

  **Migration**
  - **`custom_functions_upsert`:** Replace `userDefinedEnv` with `environmentVariables`. Remove `testPayloads`, `promote`, and `setActive`; use `custom_functions_test_run` and `custom_functions_promote_version` instead.
  - **`custom_functions_test_run`:** `userDefinedEnv` was removed. Unsaved trials run without env vars; stored runs use the saved environment.
  - **`custom_functions_get_code`:** Returns `settings` and `environmentVariables` instead of `context`.
  - **On update:** Omit `code` or `allowedHosts` to keep saved values. `[]` means localhost only.
  - **Permissions:** The custom functions server now requests `ConnectDataSilos`. Re-authorize MCP when prompted.

### Patch Changes

- 510f6e4: Inventory and custom-function MCP tool descriptions are clearer for finding CUSTOM_FUNCTION silos and planning DSR integrations.

  The custom functions server now requests `ConnectDataSilos` during OAuth consent (re-authorize when prompted). Signing helpers and GraphQL support for draft/active versions are in place for upcoming tool updates.

- 1e03c24: `custom_functions_get_code`, `custom_functions_test_run`, and `custom_functions_promote_version` now align with a save → test → promote draft workflow, with clearer `nextStep` guidance after each step.
- Updated dependencies [510f6e4]
- Updated dependencies [8c88bad]
  - @transcend-io/mcp-server-base@2.5.5

## 0.2.6

### Patch Changes

- 393020f: Ensure all prod dependencies use caret (^) SemVer ranges
- Updated dependencies [393020f]
  - @transcend-io/mcp-server-base@2.5.4
  - @transcend-io/privacy-types@6.3.1

## 0.2.5

### Patch Changes

- Updated dependencies [f02f57e]
  - @transcend-io/privacy-types@6.3.0
  - @transcend-io/mcp-server-base@2.5.3

## 0.2.4

### Patch Changes

- Updated dependencies [e819811]
  - @transcend-io/mcp-server-base@2.5.2
  - @transcend-io/privacy-types@6.2.1

## 0.2.3

### Patch Changes

- Updated dependencies [3ae909e]
  - @transcend-io/privacy-types@6.2.0

## 0.2.2

### Patch Changes

- 9331229: Require human confirmation before Policy Engine publish/go-live and Custom Function upsert, promote, and test-run actions so those changes cannot run without your approval.

## 0.2.1

### Patch Changes

- Updated dependencies [f3a7dc8]
  - @transcend-io/mcp-server-base@2.5.1

## 0.2.0

### Minor Changes

- f5294d8: Add the Custom Functions MCP domain with list and get_code tools that unwrap signed source to plaintext without exposing JWTs.
- 7d2ba42: Add custom_functions_test_run and optional upsert testPayloads so agents can execute stored or unsaved code and set successfulTestRun when tests pass. Save and promote do not require a passing test.
- 8f8a9a0: Add custom_functions_upsert and custom_functions_promote_version: sign plaintext through Sombra, auto-resolve sombraId, auto-create a customFunction silo for DSR creates, and promote drafts.

### Patch Changes

- f5294d8: Adds read tools for custom functions
- 8f8a9a0: adds custom function upsert and promote tools
- Updated dependencies [f5294d8]
- Updated dependencies [fcbc71b]
- Updated dependencies [b86b173]
- Updated dependencies [c052029]
- Updated dependencies [8f8a9a0]
- Updated dependencies [20b054b]
  - @transcend-io/mcp-server-base@2.5.0
  - @transcend-io/privacy-types@6.1.0

## 0.1.0

### Minor Changes

- Initial Custom Functions MCP toolset.
