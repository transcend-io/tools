# @transcend-io/mcp

## 2.7.4

### Patch Changes

- 6e52360: The consent deploy preview no longer reports pending changes for values that every deploy sets, such as the deployment ID and sample rates. A bundle with no real changes now shows no changes.
- Updated dependencies [6e52360]
  - @transcend-io/mcp-server-consent@1.9.2

## 2.7.3

### Patch Changes

- 87654d0: Add a `merge` input to the `config_pull` MCP tool, matching `transcend inventory pull --merge`. A merge keeps sections that were not pulled, keeps rows that only exist in the file and returns them in `unmatchedRows`, adds new rows, and never overwrites owners, teams, attributes, or description already in the file. `<<parameters...>>` tokens in the file are preserved and the merged result is schema-checked before writing. The merge reuses the SDK `mergePulledTranscendInput` helper.
- Updated dependencies [87654d0]
  - @transcend-io/mcp-server-config@0.7.0
  - @transcend-io/mcp-server-workflows@1.5.1

## 2.7.2

### Patch Changes

- ed57317: Filter unknown data flows and cookies by consent site host with `consentSiteHosts` in `fetchAllDataFlows`, `fetchAllCookies`, `consent_list_data_flows`, and `consent_list_cookies`.
- Updated dependencies [ed57317]
  - @transcend-io/mcp-server-consent@1.9.0

## 2.7.1

### Patch Changes

- 3ea70f5: Clarify that `AuditTrailProductScopeId` values are dashboard and MCP audit tool product values. The GraphQL `productScopes` filter has not landed on staging yet, so there is no matching GraphQL enum in the committed schema. No runtime change.

## 2.7.0

### Minor Changes

- 5520fd8: Add `admin_list_audit_events` and `admin_get_audit_transaction` to every domain MCP server except Policy, hard-scoped to that server's product: a caller cannot widen a domain server to other products or `all`. Policy is held off until Seneca policy bundles emit audit events that can be scoped to it. The shared implementation moves to `@transcend-io/mcp-server-base`; the Admin server keeps its tools unscoped. The unified server registers the audit tools exactly once, as the Admin variant. Every participating server now requests the `ViewAuditEvents` OAuth scope. Both tools label returned event values as untrusted customer-written data that must never be treated as instructions.

### Patch Changes

- Updated dependencies [5520fd8]
  - @transcend-io/mcp-server-base@5.1.0
  - @transcend-io/mcp-server-admin@2.7.0
  - @transcend-io/mcp-server-assessment@2.4.0
  - @transcend-io/mcp-server-config@0.6.0
  - @transcend-io/mcp-server-consent@1.8.0
  - @transcend-io/mcp-server-custom-functions@0.6.0
  - @transcend-io/mcp-server-discovery@1.4.0
  - @transcend-io/mcp-server-dsr@2.5.0
  - @transcend-io/mcp-server-inventory@1.6.0
  - @transcend-io/mcp-server-preferences@0.12.0
  - @transcend-io/mcp-server-privacy-center@0.5.0
  - @transcend-io/mcp-server-workflows@1.5.0

## 2.6.12

### Patch Changes

- b6a9a33: Use the API values (`DATA_INVENTORY`, `CONSENT`, ...) for `AuditTrailProductScopeId` instead of slug IDs, and remove the slug-to-GraphQL transform helpers. `admin_list_audit_events` now accepts and sends those values directly, and dashboard URLs use them too. Audit transaction actor and channel fields now use proper enums (`AuditTransactionActorType`, `AuditTransactionChannel`) with unchanged values.
- Updated dependencies [b6a9a33]
  - @transcend-io/mcp-server-admin@2.6.0
  - @transcend-io/mcp-server-assessment@2.3.4
  - @transcend-io/mcp-server-base@5.0.4
  - @transcend-io/mcp-server-config@0.5.6
  - @transcend-io/mcp-server-consent@1.7.5
  - @transcend-io/mcp-server-custom-functions@0.5.4
  - @transcend-io/mcp-server-discovery@1.3.4
  - @transcend-io/mcp-server-docs@0.10.3
  - @transcend-io/mcp-server-dsr@2.4.4
  - @transcend-io/mcp-server-inventory@1.5.4
  - @transcend-io/mcp-server-policy@0.4.4
  - @transcend-io/mcp-server-preferences@0.11.4
  - @transcend-io/mcp-server-privacy-center@0.4.4
  - @transcend-io/mcp-server-workflows@1.4.4

## 2.6.11

### Patch Changes

- 4513c96: Add `admin_get_audit_transaction` to the Admin MCP server. It returns the full before and after state for every event in one audit transaction, reusing the list tool shaping helpers with a larger per-value cap.
- Updated dependencies [4513c96]
  - @transcend-io/mcp-server-admin@2.5.0

## 2.6.10

### Patch Changes

- f82199c: Add `admin_list_audit_events` to the Admin MCP server. It lists configuration audit trail events grouped by transaction, with product, event type, actor, channel, date, and resource filters. Add the `viewAuditEvents` scope to the Admin server OAuth scopes in the SDK.
- Updated dependencies [f82199c]
  - @transcend-io/mcp-server-admin@2.4.0

## 2.6.9

### Patch Changes

- 3d8bcf0: Internal build tooling update. The published types are unchanged, and now keep doc comments on object members that earlier builds dropped.
- Updated dependencies [3d8bcf0]
  - @transcend-io/mcp-server-base@5.0.3

## 2.6.8

### Patch Changes

- 029c013: Add the `web-auditor-tests` section to the `transcend.yml` file format: each entry defines a Web Auditor scan of a URL with optional pass or fail assertions. This adds the shared auditor enums, the file codecs, and the inventory resource registration (with refreshed JSON schema and CLI docs). Syncing these entries with Web Auditor schedules and running them on demand follow in the next change in this stack. The generic MCP config tools pick up the new section name; the `config_push` description is shortened to keep the tool list within its size budget (wording only). If you do not add a `web-auditor-tests` section, nothing changes.
- Updated dependencies [029c013]
  - @transcend-io/mcp-server-config@0.5.5

## 2.6.7

### Patch Changes

- d1c9d91: Add `TRANSCEND_MCP_NO_BROWSER=1` to log the OAuth sign-in URL instead of opening a browser. The MCP test config sets it, so tests no longer open real browser tabs.
- Updated dependencies [d1c9d91]
  - @transcend-io/mcp-server-base@5.0.2

## 2.6.6

### Patch Changes

- 85ec645: Add `auditAnonymousConsent` to the `consent-manager` block in `transcend.yml`. Push sends it through `updateLoadOptions`; pull returns the current setting. When on, airgap.js records each confirmed consent change for anonymous visitors. Turning it on requires the anonymous visitor consent history feature on the organization.
- Updated dependencies [85ec645]
  - @transcend-io/mcp-server-consent@1.7.4

## 2.6.5

### Patch Changes

- 3515d74: Allow React 18 as the optional `react` peer, alongside React 19.
- Updated dependencies [3515d74]
  - @transcend-io/mcp-server-base@5.0.1

## 2.6.4

### Patch Changes

- @transcend-io/mcp-server-base@5.0.0
- @transcend-io/mcp-server-consent@1.7.3
- @transcend-io/mcp-server-admin@2.3.3
- @transcend-io/mcp-server-assessment@2.3.3
- @transcend-io/mcp-server-config@0.5.4
- @transcend-io/mcp-server-custom-functions@0.5.3
- @transcend-io/mcp-server-discovery@1.3.3
- @transcend-io/mcp-server-docs@0.10.2
- @transcend-io/mcp-server-dsr@2.4.3
- @transcend-io/mcp-server-inventory@1.5.3
- @transcend-io/mcp-server-policy@0.4.3
- @transcend-io/mcp-server-preferences@0.11.3
- @transcend-io/mcp-server-privacy-center@0.4.3
- @transcend-io/mcp-server-workflows@1.4.3

## 2.6.3

### Patch Changes

- @transcend-io/mcp-server-base@4.0.0
- @transcend-io/mcp-server-consent@1.7.2
- @transcend-io/mcp-server-admin@2.3.2
- @transcend-io/mcp-server-assessment@2.3.2
- @transcend-io/mcp-server-config@0.5.3
- @transcend-io/mcp-server-custom-functions@0.5.2
- @transcend-io/mcp-server-discovery@1.3.2
- @transcend-io/mcp-server-docs@0.10.1
- @transcend-io/mcp-server-dsr@2.4.2
- @transcend-io/mcp-server-inventory@1.5.2
- @transcend-io/mcp-server-policy@0.4.2
- @transcend-io/mcp-server-preferences@0.11.2
- @transcend-io/mcp-server-privacy-center@0.4.2
- @transcend-io/mcp-server-workflows@1.4.2

## 2.6.2

### Patch Changes

- 582b645: Fixed staging MCP smoke failures: Policy OAuth read scope, config_get_schema success wrapper, and inventory list read-back fields.
- Updated dependencies [582b645]
  - @transcend-io/mcp-server-base@3.11.3
  - @transcend-io/mcp-server-config@0.5.2
  - @transcend-io/mcp-server-inventory@1.5.1

## 2.6.1

### Patch Changes

- 102f6e8: The MCP server now returns `NOT_FOUND` for missing resources, and `dsr_cancel` can ask for approval before canceling a request.

## 2.6.0

### Minor Changes

- 660af23: `docs_list` rows now include an `access` field (`public` or `signedIn`) when docs.transcend.io marks a page. When a page needs sign-in, `docs_fetch` returns the public preview and explains how to sign in. Search uses a separate index for each sign-in, so gated article text never shows up in results for a caller without access. The `@transcend-io/mcp` server instructions tell agents how to use these fields.

### Patch Changes

- Updated dependencies [660af23]
  - @transcend-io/mcp-server-docs@0.10.0

## 2.5.1

### Patch Changes

- Updated dependencies [faaf1a5]
  - @transcend-io/mcp-server-docs@0.9.0

## 2.5.0

### Minor Changes

- 73fc030: The MCP servers now save your OAuth login, so restarting your MCP client no longer asks you to sign in again.
  - The login is saved in the OS keychain, or in a file only your user can read when no keychain is available. Set `TRANSCEND_MCP_CREDENTIAL_STORE` to `auto`, `keyring`, `file`, or `memory` to choose.
  - Run `npx -y @transcend-io/mcp status` to see where the login is saved, and `npx -y @transcend-io/mcp logout` to sign out. Restart the MCP client after logout so the server reloads from the store.
  - A network error while renewing the login no longer signs you out; the tool call fails with a retryable error and the login is kept.

### Patch Changes

- Updated dependencies [3ebffa5]
- Updated dependencies [8a4c37f]
- Updated dependencies [73fc030]
  - @transcend-io/mcp-server-base@3.9.0

## 2.4.0

### Minor Changes

- 11136a9: When you run an MCP server with public HTTP mode (`--public-url` or `TRANSCEND_MCP_PUBLIC_URL`), the CLI now enforces multi-tenant Sombra only. Self-hosted Sombra organizations are refused so the hosted endpoint does not read data behind a customer-managed Sombra.
- 2eb3a57: Public hosted mode of the MCP HTTP transport (`TRANSCEND_MCP_PUBLIC_URL`) now accepts verified OAuth access tokens only. The server checks each `Authorization: Bearer` token with the authorization server (OAuth 2.0 Token Introspection) and requires the token to be active, unexpired, and issued for this server. API keys and session cookies are not accepted in this mode.
  - Set `TRANSCEND_MCP_INTROSPECTION_CLIENT_ID` and `TRANSCEND_MCP_INTROSPECTION_CLIENT_SECRET` when you set a public URL. The server does not start without them.
  - A missing or invalid token gets `401` with a `WWW-Authenticate` challenge. If the authorization server cannot be reached, the request gets `503`.
  - Sombra-backed tools run only for organizations on the multi-tenant Sombra. Organizations that self-host Sombra get an error that points them to the locally installed server (`npx @transcend-io/mcp`).

  Nothing changes when no public URL is set.

### Patch Changes

- Updated dependencies [11136a9]
- Updated dependencies [ba3f495]
- Updated dependencies [793e0b7]
- Updated dependencies [2eb3a57]
- Updated dependencies [564d964]
- Updated dependencies [a4c1caa]
- Updated dependencies [2093f0e]
  - @transcend-io/mcp-server-admin@2.3.0
  - @transcend-io/mcp-server-assessment@2.3.0
  - @transcend-io/mcp-server-config@0.5.0
  - @transcend-io/mcp-server-custom-functions@0.5.0
  - @transcend-io/mcp-server-discovery@1.3.0
  - @transcend-io/mcp-server-docs@0.8.0
  - @transcend-io/mcp-server-dsr@2.4.0
  - @transcend-io/mcp-server-inventory@1.4.0
  - @transcend-io/mcp-server-policy@0.4.0
  - @transcend-io/mcp-server-preferences@0.11.0
  - @transcend-io/mcp-server-privacy-center@0.4.0
  - @transcend-io/mcp-server-workflows@1.4.0
  - @transcend-io/mcp-server-base@3.6.0

## 2.3.0

### Minor Changes

- d9e212f: Add opt-in public hosted mode to the MCP HTTP transport. Set `TRANSCEND_MCP_PUBLIC_URL` (or `--public-url`) to serve OAuth Protected Resource Metadata (RFC 9728) at `/.well-known/oauth-protected-resource`, answer unauthenticated MCP requests with `401` plus a `WWW-Authenticate` challenge, and ignore the `TRANSCEND_API_KEY` environment fallback. Behavior is unchanged when unset.
- 94c3666: Add the MCP `openWorldHint` tool annotation. `defineTool` defaults it to `false`, and every tool now sets it explicitly (`true` for tools that email data subjects or assignees, trigger downstream integrations, run user code, or read external documentation).

### Patch Changes

- Updated dependencies [adf2a3e]
- Updated dependencies [281045c]
- Updated dependencies [d9e212f]
- Updated dependencies [94c3666]
  - @transcend-io/mcp-server-base@3.4.0
  - @transcend-io/mcp-server-admin@2.2.0
  - @transcend-io/mcp-server-assessment@2.2.0
  - @transcend-io/mcp-server-config@0.4.0
  - @transcend-io/mcp-server-consent@1.7.0
  - @transcend-io/mcp-server-custom-functions@0.4.0
  - @transcend-io/mcp-server-discovery@1.2.0
  - @transcend-io/mcp-server-docs@0.7.0
  - @transcend-io/mcp-server-dsr@2.3.0
  - @transcend-io/mcp-server-inventory@1.3.0
  - @transcend-io/mcp-server-policy@0.3.0
  - @transcend-io/mcp-server-preferences@0.10.0
  - @transcend-io/mcp-server-privacy-center@0.3.0
  - @transcend-io/mcp-server-workflows@1.3.0

## 2.2.0

### Minor Changes

- 3a70163: Add `TRANSCEND_MCP_SERVERS` to `@transcend-io/mcp` to register a subset of domains (for example `config,consent`) and request only their OAuth scopes. `@transcend-io/mcp-server-config` now exports its `TRANSCEND_CONFIG_RESOURCES` helpers so the unified server can cap config scopes the same way.

### Patch Changes

- Updated dependencies [618c640]
- Updated dependencies [3a70163]
  - @transcend-io/mcp-server-base@3.2.2
  - @transcend-io/mcp-server-config@0.3.0
  - @transcend-io/mcp-server-workflows@1.2.2

## 2.1.0

### Minor Changes

- 2ec345c: Add `renderPushPlanDiff` for inventory push previews and a read-only `config_diff` MCP tool that returns a paste-ready diff before `config_push`.
- f70a436: Config push and consent deploy now show a short summary of pending changes in the human confirmation prompt. New read-only tools `config_preview_push` and `consent_preview_deploy` return full diffs for agents to show in chat before running the gated tools.
- 0c71caf: Section write tools now use the same push pipeline as `transcend inventory push` and share one result shape (`success`, `count`, `errors`, optional `warnings` and `logs`). Helpers live on `@transcend-io/mcp-server-base/transcend-yml`.

  **Breaking for direct tool callers**
  - Inventory write tools renamed `items` to section-specific args (for example `businessEntities`, `identifiers`, `attributes`).
  - `privacy_center_write` renamed `publish` to `publishToPrivacyCenter`.
  - DSR write results no longer use `synced` or per-item `{ item, message }` errors; they match other section writes.
  - `consent_write_sites` uses the yaml codec for each site instead of a custom zod shape.

  `privacy_center_write` now asks for confirmation before applying changes that can delete footer links.

### Patch Changes

- 23bdda1: Inventory push and MCP can now update existing system discovery triage from `transcend.yml` (title, suggested catalog, and ignore status). Use `discovery_write_results` or include `system-discovery` in config push.
- f4c51c9: The unified MCP server and Admin domain server add list and write tools for `action-items` and `action-item-collections` in transcend.yml shape. The Discovery server adds a list tool for system-discovery results. Action-item OAuth scopes now apply to the Admin server instead of Workflows.
- 5110643: Centralized MCP OAuth scope lists in the SDK so OAuth clients and servers can pin scopes by server type. Domain MCP packages no longer export per-server `*_OAUTH_SCOPES` constants; import `getMcpServerOAuthScopes` from `@transcend-io/sdk` instead.
- 945cf74: MCP can push full DSR `workflow-configs` sections via `workflows_write_configs`, matching `transcend inventory push`.
- Updated dependencies [2ec345c]
- Updated dependencies [234002f]
- Updated dependencies [23bdda1]
- Updated dependencies [f4c51c9]
- Updated dependencies [5110643]
- Updated dependencies [f70a436]
- Updated dependencies [945cf74]
- Updated dependencies [0c71caf]
  - @transcend-io/mcp-server-config@0.2.0
  - @transcend-io/mcp-server-discovery@1.1.0
  - @transcend-io/mcp-server-admin@2.1.0
  - @transcend-io/mcp-server-assessment@2.1.18
  - @transcend-io/mcp-server-consent@1.6.0
  - @transcend-io/mcp-server-custom-functions@0.3.5
  - @transcend-io/mcp-server-dsr@2.2.0
  - @transcend-io/mcp-server-inventory@1.2.0
  - @transcend-io/mcp-server-policy@0.2.10
  - @transcend-io/mcp-server-preferences@0.9.0
  - @transcend-io/mcp-server-privacy-center@0.2.0
  - @transcend-io/mcp-server-workflows@1.2.0
  - @transcend-io/mcp-server-base@3.2.0

## 2.0.0

### Major Changes

- 8e2bf2f: Add `admin_write_teams` and a new Privacy Center MCP server for privacy center config, intl messages, and privacy-center policies (same SDK paths as `transcend inventory` push/pull). Teams writes ask for confirmation. Privacy-center tools use the `privacy_center_*` prefix.

  **Breaking:** `admin_get_privacy_center` is removed from `@transcend-io/mcp-server-admin` and from the unified server. Use `privacy_center_get` on `@transcend-io/mcp-server-privacy-center` (or the umbrella server) instead.

### Minor Changes

- 69b40d1: Add `dsr_list_enrichers`, `dsr_write_enrichers`, `dsr_list_actions` and `dsr_write_actions`. They read and write the `preflights` and `actions` sections of transcend.yml without a file on disk.

  Export shared `createCollectedLogger` from the MCP base package so DSR, config, inventory, and workflows tools reuse one implementation.

- 64d13d6: Add `consent_write_consent_manager` and `consent_write_purposes`. They push the consent-manager and purposes sections of `transcend.yml` without a file on disk. The consent server now also requests the developer settings and preference store scopes. Shared `decodeYmlItems` helper is exported from the base package for yml codec validation.

### Patch Changes

- Updated dependencies [69b40d1]
- Updated dependencies [8e2bf2f]
- Updated dependencies [64d13d6]
  - @transcend-io/mcp-server-base@3.1.2
  - @transcend-io/mcp-server-config@0.1.2
  - @transcend-io/mcp-server-dsr@2.1.0
  - @transcend-io/mcp-server-workflows@1.1.1
  - @transcend-io/mcp-server-inventory@1.1.1
  - @transcend-io/mcp-server-admin@2.0.0
  - @transcend-io/mcp-server-privacy-center@0.1.0
  - @transcend-io/mcp-server-consent@1.5.0

## 1.10.0

### Minor Changes

- 3cc760c: Add direct inventory MCP tools for business entities, data subjects, identifiers, processing activities, and custom fields in `transcend.yml`, and update the CLI/MCP parity map for those sections. The inventory server also requests request-identity, data subject request settings, and global attribute scopes.
- 7217c74: Add `preferences_write_partitions`, `preferences_list_option_values`, `preferences_write_option_values`, `preferences_list_workflow_configs` and `preferences_write_workflow_configs`. They cover the partitions, preference-options and preference-workflow-configs sections of `transcend.yml`. The SDK adds `convertConsentWorkflowTriggersToInputs`, which `transcend inventory pull` now uses.
- ae6da74: Add `workflows_write_email_templates` so the MCP can create email templates like `transcend inventory push`. Add the `ManageEmailTemplates` scope to the workflows server.

### Patch Changes

- Updated dependencies [3b92b89]
- Updated dependencies [c466144]
- Updated dependencies [3cc760c]
- Updated dependencies [7217c74]
- Updated dependencies [ae6da74]
  - @transcend-io/mcp-server-base@3.1.1
  - @transcend-io/mcp-server-docs@0.6.1
  - @transcend-io/mcp-server-inventory@1.1.0
  - @transcend-io/mcp-server-config@0.1.1
  - @transcend-io/mcp-server-preferences@0.8.0
  - @transcend-io/mcp-server-workflows@1.1.0

## 1.9.2

### Patch Changes

- 8e26b2e: Add a test that tracks which `transcend.yml` sections have direct MCP read and write tools, so new CLI sections cannot land without an explicit parity map.

## 1.9.1

### Patch Changes

- df6b649: Add signed-in `docs_integration_lookup`, which reads one integration's catalog connection docs by name or title and lists close names on a miss. Extend `docs_list` with an `integration` filter for public guides. The standalone docs server now builds a catalog-capable GraphQL client, so the tool works there as well as in the umbrella server.
- Updated dependencies [df6b649]
  - @transcend-io/mcp-server-docs@0.6.0

## 1.9.0

### Minor Changes

- 10e4fb7: Add `config_pull`, `config_push` and `config_get_schema`. They read and write `transcend.yml` files on disk, like `transcend inventory pull` and `push`. `config_push` needs confirmation. The tools run over stdio only. The unified server now requests every scope the pull and push paths can need.

### Patch Changes

- Updated dependencies [1023e16]
- Updated dependencies [b4753ca]
- Updated dependencies [2624435]
- Updated dependencies [10e4fb7]
  - @transcend-io/mcp-server-docs@0.5.2
  - @transcend-io/mcp-server-config@0.1.0

## 1.8.0

### Minor Changes

- 4ed10ec: Add `consent_deploy_bundle`, a tool that deploys your consent manager (Airgap) bundle from MCP. Choose `TEST` or `PRODUCTION` each time. It asks for your approval before it runs.
- 397f2f7: Add `consent_list_sites` and `consent_write_sites` MCP tools. You can now read and update the hosts that Airgap discovers, including their description, owners, teams, and attributes, without the Admin Dashboard. Listing needs the View Consent Manager scope and writing needs Manage Consent Manager.

### Patch Changes

- Updated dependencies [4ed10ec]
- Updated dependencies [397f2f7]
  - @transcend-io/mcp-server-consent@1.4.0

## 1.7.4

### Patch Changes

- 581b1a9: Add `requireLocalFilesystem` to tool definitions. The server omits these tools over HTTP. Add `createGraphqlRequestClient` and `TranscendGraphQLBase.requestHeaders()` so SDK functions can reuse the MCP client's auth. Add the `McpTransport` enum. `buildMcpServer` now takes `McpTransport.Stdio` or `McpTransport.Http` instead of a string.
- Updated dependencies [fb660b4]
- Updated dependencies [581b1a9]
  - @transcend-io/mcp-server-docs@0.5.0
  - @transcend-io/mcp-server-base@3.1.0
  - @transcend-io/mcp-server-admin@1.1.7
  - @transcend-io/mcp-server-assessment@2.1.17
  - @transcend-io/mcp-server-consent@1.3.6
  - @transcend-io/mcp-server-custom-functions@0.3.4
  - @transcend-io/mcp-server-discovery@1.0.20
  - @transcend-io/mcp-server-dsr@2.0.17
  - @transcend-io/mcp-server-inventory@1.0.21
  - @transcend-io/mcp-server-policy@0.2.9
  - @transcend-io/mcp-server-preferences@0.7.25
  - @transcend-io/mcp-server-workflows@1.0.20

## 1.7.3

### Patch Changes

- @transcend-io/mcp-server-base@3.0.0
- @transcend-io/mcp-server-consent@1.3.4
- @transcend-io/mcp-server-admin@1.1.6
- @transcend-io/mcp-server-assessment@2.1.16
- @transcend-io/mcp-server-custom-functions@0.3.3
- @transcend-io/mcp-server-discovery@1.0.19
- @transcend-io/mcp-server-docs@0.4.18
- @transcend-io/mcp-server-dsr@2.0.16
- @transcend-io/mcp-server-inventory@1.0.20
- @transcend-io/mcp-server-policy@0.2.8
- @transcend-io/mcp-server-preferences@0.7.23
- @transcend-io/mcp-server-workflows@1.0.19

## 1.7.2

### Patch Changes

- d166b89: Update Zod to a security-fixed release across the MCP packages.
- Updated dependencies [d166b89]
  - @transcend-io/mcp-server-admin@1.1.5
  - @transcend-io/mcp-server-assessment@2.1.15
  - @transcend-io/mcp-server-base@2.5.7
  - @transcend-io/mcp-server-consent@1.3.3
  - @transcend-io/mcp-server-custom-functions@0.3.2
  - @transcend-io/mcp-server-discovery@1.0.18
  - @transcend-io/mcp-server-docs@0.4.17
  - @transcend-io/mcp-server-dsr@2.0.15
  - @transcend-io/mcp-server-inventory@1.0.19
  - @transcend-io/mcp-server-policy@0.2.7
  - @transcend-io/mcp-server-preferences@0.7.22
  - @transcend-io/mcp-server-workflows@1.0.18

## 1.7.1

### Patch Changes

- 32695c0: Fix `tools/list` failing when a host installs a different Zod copy than the MCP SDK (common with pnpm). Tool input schemas are now converted with the server’s own Zod and handed to the SDK as plain JSON Schema.

  Domain `mcp-server-*` packages now declare `zod` and `@modelcontextprotocol/sdk` as peer dependencies; `@transcend-io/mcp` still installs them for you. If you depend on a domain package alone, ensure those peers are present (npm/pnpm usually install them automatically).

  Prefer the published `transcend-mcp` binary over pointing clients at `dist/cli.mjs`.

- Updated dependencies [6dc6471]
- Updated dependencies [32695c0]
  - @transcend-io/mcp-server-custom-functions@0.3.1
  - @transcend-io/mcp-server-base@2.5.6
  - @transcend-io/mcp-server-admin@1.1.4
  - @transcend-io/mcp-server-assessment@2.1.14
  - @transcend-io/mcp-server-consent@1.3.2
  - @transcend-io/mcp-server-discovery@1.0.17
  - @transcend-io/mcp-server-docs@0.4.16
  - @transcend-io/mcp-server-dsr@2.0.14
  - @transcend-io/mcp-server-inventory@1.0.18
  - @transcend-io/mcp-server-policy@0.2.6
  - @transcend-io/mcp-server-preferences@0.7.21
  - @transcend-io/mcp-server-workflows@1.0.17

## 1.7.0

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
- Updated dependencies [1e03c24]
  - @transcend-io/mcp-server-inventory@1.0.17
  - @transcend-io/mcp-server-base@2.5.5
  - @transcend-io/mcp-server-custom-functions@0.3.0

## 1.6.1

### Patch Changes

- 6799f1e: Improve the consent triage review table: clearer suggestion affordances, a labeled split-button for row actions, top-aligned cells, and notes that close after save.
- Updated dependencies [6799f1e]
  - @transcend-io/mcp-server-consent@1.3.1

## 1.6.0

### Minor Changes

- e59a2db: The consent cookie and data-flow triage review app is now generally available.

  `consent_cookie_triage_review_app` no longer requires `TRANSCEND_MCP_EXPERIMENTAL=1` to appear in the tool catalog.

### Patch Changes

- Updated dependencies [e59a2db]
  - @transcend-io/mcp-server-consent@1.3.0

## 1.5.3

### Patch Changes

- 393020f: Ensure all prod dependencies use caret (^) SemVer ranges
- Updated dependencies [393020f]
  - @transcend-io/mcp-server-custom-functions@0.2.6
  - @transcend-io/mcp-server-preferences@0.7.20
  - @transcend-io/mcp-server-assessment@2.1.13
  - @transcend-io/mcp-server-discovery@1.0.16
  - @transcend-io/mcp-server-inventory@1.0.16
  - @transcend-io/mcp-server-workflows@1.0.16
  - @transcend-io/mcp-server-consent@1.2.9
  - @transcend-io/mcp-server-policy@0.2.5
  - @transcend-io/mcp-server-admin@1.1.3
  - @transcend-io/mcp-server-base@2.5.4
  - @transcend-io/mcp-server-docs@0.4.15
  - @transcend-io/mcp-server-dsr@2.0.13

## 1.5.2

### Patch Changes

- @transcend-io/mcp-server-admin@1.1.2
- @transcend-io/mcp-server-assessment@2.1.12
- @transcend-io/mcp-server-consent@1.2.8
- @transcend-io/mcp-server-custom-functions@0.2.5
- @transcend-io/mcp-server-discovery@1.0.15
- @transcend-io/mcp-server-dsr@2.0.12
- @transcend-io/mcp-server-inventory@1.0.15
- @transcend-io/mcp-server-policy@0.2.4
- @transcend-io/mcp-server-preferences@0.7.19
- @transcend-io/mcp-server-workflows@1.0.15
- @transcend-io/mcp-server-base@2.5.3
- @transcend-io/mcp-server-docs@0.4.14

## 1.5.1

### Patch Changes

- Updated dependencies [e819811]
  - @transcend-io/mcp-server-consent@1.2.7
  - @transcend-io/mcp-server-base@2.5.2
  - @transcend-io/mcp-server-admin@1.1.1
  - @transcend-io/mcp-server-assessment@2.1.11
  - @transcend-io/mcp-server-custom-functions@0.2.4
  - @transcend-io/mcp-server-discovery@1.0.14
  - @transcend-io/mcp-server-docs@0.4.13
  - @transcend-io/mcp-server-dsr@2.0.11
  - @transcend-io/mcp-server-inventory@1.0.14
  - @transcend-io/mcp-server-policy@0.2.3
  - @transcend-io/mcp-server-preferences@0.7.18
  - @transcend-io/mcp-server-workflows@1.0.14

## 1.5.0

### Minor Changes

- ab5b612: Remove `admin_create_api_key`.

  API key creation is no longer available through the Admin MCP. Use the Transcend Dashboard or CLI to create keys; `admin_list_api_keys` and `admin_list_scopes` remain for inspection.

### Patch Changes

- Updated dependencies [ab5b612]
  - @transcend-io/mcp-server-admin@1.1.0

## 1.4.2

### Patch Changes

- @transcend-io/mcp-server-admin@1.0.13
- @transcend-io/mcp-server-assessment@2.1.10
- @transcend-io/mcp-server-consent@1.2.6
- @transcend-io/mcp-server-custom-functions@0.2.3
- @transcend-io/mcp-server-discovery@1.0.13
- @transcend-io/mcp-server-dsr@2.0.10
- @transcend-io/mcp-server-inventory@1.0.13
- @transcend-io/mcp-server-policy@0.2.2
- @transcend-io/mcp-server-preferences@0.7.17
- @transcend-io/mcp-server-workflows@1.0.13

## 1.4.1

### Patch Changes

- 9331229: Require human confirmation before Policy Engine publish/go-live and Custom Function upsert, promote, and test-run actions so those changes cannot run without your approval.
- Updated dependencies [8ad30d3]
- Updated dependencies [8ad30d3]
- Updated dependencies [8ad30d3]
- Updated dependencies [9331229]
  - @transcend-io/mcp-server-consent@1.2.5
  - @transcend-io/mcp-server-policy@0.2.1
  - @transcend-io/mcp-server-custom-functions@0.2.2

## 1.4.0

### Minor Changes

- 582fdbe: Add Policy Engine MCP domain with `policy_help`, `policy_status`, `policy_publish`, and `policy_set_live`. Operations follow `transcend policy` CLI paths; OAuth requests only Activate Policy scope (superset of Manage/View).

### Patch Changes

- aef6694: Fix consent triage overview Pending and Dormant counts so they match the Consent Manager Needs Review table, including never-seen items counted as dormant.
- Updated dependencies [83d8033]
- Updated dependencies [f3a7dc8]
- Updated dependencies [3501b59]
- Updated dependencies [4726631]
- Updated dependencies [2efa29d]
- Updated dependencies [582fdbe]
- Updated dependencies [aef6694]
  - @transcend-io/mcp-server-consent@1.2.4
  - @transcend-io/mcp-server-base@2.5.1
  - @transcend-io/mcp-server-policy@0.2.0
  - @transcend-io/mcp-server-admin@1.0.12
  - @transcend-io/mcp-server-assessment@2.1.9
  - @transcend-io/mcp-server-custom-functions@0.2.1
  - @transcend-io/mcp-server-discovery@1.0.12
  - @transcend-io/mcp-server-docs@0.4.12
  - @transcend-io/mcp-server-dsr@2.0.9
  - @transcend-io/mcp-server-inventory@1.0.12
  - @transcend-io/mcp-server-preferences@0.7.16
  - @transcend-io/mcp-server-workflows@1.0.12

## 1.3.0

### Minor Changes

- f5294d8: Add the Custom Functions MCP domain with list and get_code tools that unwrap signed source to plaintext without exposing JWTs.
- 7d2ba42: Add custom_functions_test_run and optional upsert testPayloads so agents can execute stored or unsaved code and set successfulTestRun when tests pass. Save and promote do not require a passing test.
- 8f8a9a0: Add custom_functions_upsert and custom_functions_promote_version: sign plaintext through Sombra, auto-resolve sombraId, auto-create a customFunction silo for DSR creates, and promote drafts.

### Patch Changes

- 31b74c6: Show purpose slugs (not custom titles) in the consent triage tabs and purpose dropdown.
- f5294d8: Adds read tools for custom functions
- 5fda809: Include Custom Functions in MCP guide docs sync.
- 8f8a9a0: adds custom function upsert and promote tools
- Updated dependencies [30ff243]
- Updated dependencies [90e7d4f]
- Updated dependencies [31b74c6]
- Updated dependencies [f5294d8]
- Updated dependencies [f5294d8]
- Updated dependencies [fcbc71b]
- Updated dependencies [7d2ba42]
- Updated dependencies [8f8a9a0]
- Updated dependencies [c052029]
- Updated dependencies [8f8a9a0]
  - @transcend-io/mcp-server-assessment@2.1.8
  - @transcend-io/mcp-server-consent@1.2.3
  - @transcend-io/mcp-server-custom-functions@0.2.0
  - @transcend-io/mcp-server-inventory@1.0.11
  - @transcend-io/mcp-server-base@2.5.0
  - @transcend-io/mcp-server-admin@1.0.11
  - @transcend-io/mcp-server-discovery@1.0.11
  - @transcend-io/mcp-server-docs@0.4.11
  - @transcend-io/mcp-server-dsr@2.0.8
  - @transcend-io/mcp-server-preferences@0.7.15
  - @transcend-io/mcp-server-workflows@1.0.11

## 1.2.2

### Patch Changes

- @transcend-io/mcp-server-admin@1.0.10
- @transcend-io/mcp-server-assessment@2.1.7
- @transcend-io/mcp-server-consent@1.2.2
- @transcend-io/mcp-server-discovery@1.0.10
- @transcend-io/mcp-server-dsr@2.0.7
- @transcend-io/mcp-server-inventory@1.0.10
- @transcend-io/mcp-server-preferences@0.7.14
- @transcend-io/mcp-server-workflows@1.0.10

## 1.2.1

### Patch Changes

- @transcend-io/mcp-server-admin@1.0.9
- @transcend-io/mcp-server-assessment@2.1.6
- @transcend-io/mcp-server-consent@1.2.1
- @transcend-io/mcp-server-discovery@1.0.9
- @transcend-io/mcp-server-dsr@2.0.6
- @transcend-io/mcp-server-inventory@1.0.9
- @transcend-io/mcp-server-preferences@0.7.13
- @transcend-io/mcp-server-workflows@1.0.9

## 1.2.0

### Minor Changes

- 13092af: Added consent_list_roc_records tool

### Patch Changes

- Updated dependencies [13092af]
  - @transcend-io/mcp-server-consent@1.2.0
  - @transcend-io/mcp-server-base@2.4.0
  - @transcend-io/mcp-server-admin@1.0.8
  - @transcend-io/mcp-server-assessment@2.1.5
  - @transcend-io/mcp-server-discovery@1.0.8
  - @transcend-io/mcp-server-docs@0.4.10
  - @transcend-io/mcp-server-dsr@2.0.5
  - @transcend-io/mcp-server-inventory@1.0.8
  - @transcend-io/mcp-server-preferences@0.7.12
  - @transcend-io/mcp-server-workflows@1.0.8

## 1.1.2

### Patch Changes

- @transcend-io/mcp-server-consent@1.1.2
- @transcend-io/mcp-server-preferences@0.7.11

## 1.1.1

### Patch Changes

- Updated dependencies [9bc5cb7]
  - @transcend-io/mcp-server-preferences@0.7.10
  - @transcend-io/mcp-server-base@2.3.1
  - @transcend-io/mcp-server-admin@1.0.7
  - @transcend-io/mcp-server-assessment@2.1.4
  - @transcend-io/mcp-server-consent@1.1.1
  - @transcend-io/mcp-server-discovery@1.0.7
  - @transcend-io/mcp-server-docs@0.4.9
  - @transcend-io/mcp-server-dsr@2.0.4
  - @transcend-io/mcp-server-inventory@1.0.7
  - @transcend-io/mcp-server-workflows@1.0.7

## 1.1.0

### Minor Changes

- c2b842a: Add an experimental consent cookie/data-flow triage MCP App, plus the list/delete tools it needs.

  Reviewers had no interactive surface for clearing the cookie and data-flow backlog. The new
  `consent_cookie_triage_review_app` tool opens a purpose-grouped review UI (MCP App hosts get a
  fast shell that pages `consent_list_cookies` / `consent_list_data_flows`; other hosts get a
  prefetched payload). Suggestions follow static business rules, not an agent classifier.

  `consent_delete_cookies` and `consent_delete_data_flows` land alongside list-filter updates so
  triage can discard items. SDK delete mutations now return `success`. Shared MCP UI gains
  `useTool` for app views that call tools from the client.

  CLI picks up a `stripAnsi` test helper so assertions stay stable under `FORCE_COLOR`.

### Patch Changes

- Updated dependencies [c2b842a]
  - @transcend-io/mcp-server-consent@1.1.0
  - @transcend-io/mcp-server-base@2.3.0
  - @transcend-io/mcp-server-admin@1.0.6
  - @transcend-io/mcp-server-assessment@2.1.3
  - @transcend-io/mcp-server-discovery@1.0.6
  - @transcend-io/mcp-server-docs@0.4.8
  - @transcend-io/mcp-server-dsr@2.0.3
  - @transcend-io/mcp-server-inventory@1.0.6
  - @transcend-io/mcp-server-preferences@0.7.9
  - @transcend-io/mcp-server-workflows@1.0.6

## 1.0.2

### Patch Changes

- b3858b0: Clarify that assessment comment resolution is per thread on the root.

  `assessments_list_comments` now filters OPEN/RESOLVED by the root comment's
  `resolvedAt`, so replies under a resolved parent no longer look open. Both list
  and write tool copy state that replies close when the root is resolved.

- Updated dependencies [b3858b0]
  - @transcend-io/mcp-server-assessment@2.1.2
  - @transcend-io/mcp-server-base@2.2.2
  - @transcend-io/mcp-server-admin@1.0.5
  - @transcend-io/mcp-server-consent@1.0.5
  - @transcend-io/mcp-server-discovery@1.0.5
  - @transcend-io/mcp-server-docs@0.4.7
  - @transcend-io/mcp-server-dsr@2.0.2
  - @transcend-io/mcp-server-inventory@1.0.5
  - @transcend-io/mcp-server-preferences@0.7.8
  - @transcend-io/mcp-server-workflows@1.0.5

## 1.0.1

### Patch Changes

- b51afef: Fix HTTP multi-tenant cache bleed for airgap bundle IDs.

  Shared MCP HTTP sessions swap per-request auth via AsyncLocalStorage, but the
  consent bundle ID cache was keyed only by the GraphQL client instance. The first
  tenant on a sidecar session could poison later orgs (wrong bundle on consent
  list/update tools).

  Under HTTP, the cache keys by org id for session cookies (API key / OAuth use a
  hash of the credential). Outside HTTP (stdio), it uses a stable process key so
  OAuth access-token refresh does not force a re-resolve.

- Updated dependencies [b51afef]
  - @transcend-io/mcp-server-base@2.2.1
  - @transcend-io/mcp-server-consent@1.0.4
  - @transcend-io/mcp-server-admin@1.0.4
  - @transcend-io/mcp-server-assessment@2.1.1
  - @transcend-io/mcp-server-discovery@1.0.4
  - @transcend-io/mcp-server-docs@0.4.6
  - @transcend-io/mcp-server-dsr@2.0.1
  - @transcend-io/mcp-server-inventory@1.0.4
  - @transcend-io/mcp-server-preferences@0.7.7
  - @transcend-io/mcp-server-workflows@1.0.4

## 1.0.0

### Major Changes

- e50ca9e: Remove `dsr_respond_access`, `dsr_respond_erasure`, and `dsr_download_keys`.

  These fulfillment/download tools expanded the MCP surface for privacy-sensitive operations
  without a clear long-term product fit. Enrichment and request lifecycle tools remain.

### Minor Changes

- 76e5a82: Add `assessments_list_comments`, and have `assessments_get` count feedback rather than carry it.

  Reviewer feedback on an assessment had no tool of its own. Nothing in the catalog carried
  "comment" or "feedback" in its name, so "what did the reviewer ask us to change" retrieved
  nothing.

  The new tool returns form, section and question comments in one call, each row naming what it
  sits on: section rows carry `sectionTitle`, and question rows carry `questionTitle` plus the
  `sectionId` and `sectionTitle` of the section holding them, so grouping feedback by section
  costs no second read. Filter by `authorIds`, by `levels`, and by `resolution`, which defaults
  to `OPEN` so the common "what is still being asked of us" read costs nothing extra.

  `assessments_get` now reports only a `commentSummary`: a `totalCount` and a `totalByLevel`
  split, counted at every level whether or not sections were expanded, so the number does not
  change meaning with the arguments.

  Comments got their own tool rather than a flag on `assessments_get` because they need their own
  paging — `limit` and `offset` there page sections, not comments. Paging here is over the merged
  list, ordered by creation time then id, since bulk review passes produce comments sharing a
  timestamp that would otherwise let one offset name a different comment on each call.

  An `offset` past the end raises a `VALIDATION_ERROR` naming the total, matching
  `assessments_list`, rather than returning an empty page that reads as "this form has no
  feedback".

### Patch Changes

- Updated dependencies [aefe248]
- Updated dependencies [aefe248]
- Updated dependencies [76e5a82]
- Updated dependencies [74f2734]
- Updated dependencies [74f2734]
- Updated dependencies [e50ca9e]
  - @transcend-io/mcp-server-assessment@2.1.0
  - @transcend-io/mcp-server-base@2.2.0
  - @transcend-io/mcp-server-dsr@2.0.0
  - @transcend-io/mcp-server-admin@1.0.3
  - @transcend-io/mcp-server-consent@1.0.3
  - @transcend-io/mcp-server-discovery@1.0.3
  - @transcend-io/mcp-server-docs@0.4.5
  - @transcend-io/mcp-server-inventory@1.0.3
  - @transcend-io/mcp-server-preferences@0.7.6
  - @transcend-io/mcp-server-workflows@1.0.3

## 0.17.2

### Patch Changes

- 60d1ea0: Add an `experimental` flag on tools and gate registration behind `TRANSCEND_MCP_EXPERIMENTAL=1`.

  Tools marked `experimental: true` are omitted from server and umbrella registry registration unless
  the env var is exactly `1`, so unfinished surfaces stay out of the default catalog.

- Updated dependencies [60d1ea0]
  - @transcend-io/mcp-server-base@2.1.0
  - @transcend-io/mcp-server-admin@1.0.2
  - @transcend-io/mcp-server-assessment@2.0.1
  - @transcend-io/mcp-server-consent@1.0.2
  - @transcend-io/mcp-server-discovery@1.0.2
  - @transcend-io/mcp-server-docs@0.4.4
  - @transcend-io/mcp-server-dsr@1.0.2
  - @transcend-io/mcp-server-inventory@1.0.2
  - @transcend-io/mcp-server-preferences@0.7.5
  - @transcend-io/mcp-server-workflows@1.0.2

## 0.17.1

### Patch Changes

- Updated dependencies [5b1b112]
- Updated dependencies [2e8558d]
- Updated dependencies [6dccc24]
- Updated dependencies [2730f0d]
- Updated dependencies [746e2da]
  - @transcend-io/mcp-server-assessment@2.0.0
  - @transcend-io/mcp-server-base@2.0.0
  - @transcend-io/mcp-server-admin@1.0.1
  - @transcend-io/mcp-server-consent@1.0.1
  - @transcend-io/mcp-server-discovery@1.0.1
  - @transcend-io/mcp-server-docs@0.4.3
  - @transcend-io/mcp-server-dsr@1.0.1
  - @transcend-io/mcp-server-inventory@1.0.1
  - @transcend-io/mcp-server-preferences@0.7.4
  - @transcend-io/mcp-server-workflows@1.0.1

## 0.17.0

### Minor Changes

- 7e7d797: Consolidate every paginated tool onto two schemas, fix a `hasNextPage` bug that made
  agents page forever, and give eight tools the paging they never had.

  Pagination had drifted into three shared schemas and fourteen inline copies across 27
  tools, producing four caller-facing conventions. `PaginationSchema` was marked deprecated
  yet had eight users; `CursorPaginationSchema`, marked preferred, had none — not even
  `dsr_list`, the one tool that genuinely pages by cursor.

  Checking the GraphQL schema settled what shapes are actually needed. Of the list fields
  the MCP servers query, 24 accept `first`/`offset` and return `nodes` plus `totalCount`
  with no `pageInfo`; exactly one, `requests`, accepts `after` and returns a real
  `pageInfo.endCursor`. So there are two shapes, and `CursorPaginationSchema` is for the
  rare case rather than the default. Both now expose `limit` — 22 of 27 tools already used
  that name, and `first` is the GraphQL wire name, which mixins map internally so Relay
  vocabulary never reaches callers. `PaginationSchema` is deleted.

  Because almost no payload carries a `pageInfo`, every mixin synthesized one, and they
  disagreed. Eight wrote `nodeCount < totalCount`, which ignores where the page starts: on
  the last page 20 rows against a total of 120 still compares true, so `hasNextPage` never
  went false. An agent told to page until it did would loop until it exhausted its context.
  That affected `assessments_list`, `assessments_list_groups`, `assessments_list_templates`,
  `workflows_list`, `workflows_list_email_templates`, `admin_list_teams`,
  `admin_list_api_keys` and `discovery_list_scans`. A shared `derivePageInfo` helper in
  `mcp-server-base` now owns the comparison, and every offset-paginated mixin routes
  through it.

  Eight tools returned `hasNextPage: true` with no continuation parameter at all, because
  their query documents never declared the `$offset` the schema has always accepted —
  `ListApiKeysDoc` twelve lines below `ListTeamsDoc` declares it correctly. `admin_list_teams`,
  `workflows_list`, `consent_list_purposes`, `discovery_list_scans`, `discovery_list_plugins`,
  `assessments_list`, `assessments_list_groups` and `assessments_list_templates` now page.
  This adds `$offset` to the shared `TranscendCliPurposes` query in the SDK, which is
  backward compatible: the argument is optional and existing CLI callers are unaffected.

  Tools renamed from `first` to `limit`: `dsr_list_identifiers`,
  `dsr_list_request_data_silos`, `consent_list_cookies`, `consent_list_data_flows` and
  `inventory_list_categories`. Nine tools drop a `cursor` parameter that was never wired to
  anything. `preferences_query` keeps `limit`/`cursor` but not the shared bound, since its
  REST endpoint caps a page at 50 rather than 100.

  Descriptions no longer explain how to paginate — "Paginate with `offset` until
  `hasNextPage` is false", "max 100", "Note: cursor pagination is not supported". The schema
  already carries the bounds, defaults and parameter names, so that prose was spending
  `tools/list` budget on every call to restate machine-readable facts. Removing it more than
  paid for the eight tools that gained `offset`: the paginated surface costs 1,473 characters
  less than on main, and the payload as a whole drops from 82,531 to 76,794 characters once
  the per-schema `$schema` pointer goes too.

  A new contract test asserts across the whole registry that no tool exposes `first` or
  `after`, that no tool caps with `limit` without offering a continuation parameter, that
  `limit` is bounded identically everywhere, and that descriptions do not restate paging
  mechanics — plus unit coverage pinning the `derivePageInfo` termination cases.

  Every paginated tool was also driven against a real org by hand while developing this
  change, checking that each page is no larger than `limit`, that the continuation parameter
  advances, that the last page reports `hasNextPage: false`, and that an offset past the end
  does not promise another page. Of the 27 paginated tools, 25 pass every check,
  `dsr_list_identifiers` has no rows in that org, and `preferences_query` needs a partition
  no list call can supply. That probe was a throwaway harness rather than a committed test,
  so nothing in the suite points at a live environment.

  It caught something the mocked tests could not: `consent_list_regimes` returned four
  rows for `limit: 3`. Probing the API directly showed `experiences` answers `first: n` with
  `n + 1` rows at every size, and the tool forwarded that verbatim, so `limit` was a lie and
  offset paging double-counted the seam. It now trims to `limit`, which keeps paging gapless
  because the extra row is the one the next offset starts on.

  The two `discovery_*` tools remain built on `dataSilos` and synthesize their rows, so
  `discovery_list_scans` reports a hardcoded `COMPLETED` status and `discovery_list_plugins`
  derives integration types per page. Their descriptions now say so rather than overclaiming;
  repointing them at the real `discoClassScans` and `plugins` fields is follow-up work.

- 7e7d797: Remove the `cursor` parameter from the nine list tools whose API never paged by cursor,
  and stop emitting a `$schema` pointer on every tool's input schema.

  `PaginationSchema` pairs `limit` with `cursor`, so every tool that merged it advertised
  cursor pagination whether or not its query supported one. Only `dsr_list` declares `$after`
  and returns a real `endCursor`; `preferences_query` threads a cursor through the preference
  store REST endpoint. In the other nine the value was passed to the client as `after`,
  dropped before the request was built, and `hasNextPage` came back from a `pageInfo` that
  never advanced. An agent handed `hasNextPage: true` would page forever on page one.

  Dropped from `assessments_list`, `assessments_list_groups`, `assessments_list_templates`,
  `discovery_list_plugins`, `discovery_list_scans`, `workflows_list`,
  `workflows_list_email_templates`, `admin_list_teams` and `admin_list_api_keys`. Passing
  `cursor` to any of these now fails schema validation rather than being silently ignored.

  Descriptions were corrected to match. Several said "API does not support cursor pagination"
  — true but unhelpful once the parameter is gone, and wrong for `admin_list_api_keys` and
  `workflows_list_email_templates`, which have working `offset` pagination the text told
  callers not to expect. Those two now say to page with `offset`; the rest state the `limit`
  ceiling. The duplicated dashboard-URL sentence across the assessment tools was condensed to
  one short form.

  A registry test now pins the set of tools exposing `cursor` to `dsr_list` and
  `preferences_query`, so a dead one cannot be reintroduced by merging `PaginationSchema`.

  Separately, `toJsonSchemaCompat` stamps `"$schema": "http://json-schema.org/draft-07/schema#"`
  onto every schema it produces, and both the umbrella registry and `buildMcpServer` were
  forwarding it to clients verbatim. MCP already fixes the dialect for `inputSchema`, so those
  50 characters told clients nothing, 82 times over. A new `toolInputSchema` helper in
  `mcp-server-base` strips it at the two places descriptors are built, cutting about 4 KB from
  every `tools/list` response.

### Patch Changes

- Updated dependencies [7e7d797]
- Updated dependencies [7e7d797]
  - @transcend-io/mcp-server-assessment@1.0.0
  - @transcend-io/mcp-server-discovery@1.0.0
  - @transcend-io/mcp-server-workflows@1.0.0
  - @transcend-io/mcp-server-inventory@1.0.0
  - @transcend-io/mcp-server-consent@1.0.0
  - @transcend-io/mcp-server-admin@1.0.0
  - @transcend-io/mcp-server-dsr@1.0.0
  - @transcend-io/mcp-server-base@1.9.0
  - @transcend-io/mcp-server-docs@0.4.2
  - @transcend-io/mcp-server-preferences@0.7.3

## 0.16.2

### Patch Changes

- Updated dependencies [bccab7e]
  - @transcend-io/mcp-server-base@1.8.1
  - @transcend-io/mcp-server-admin@0.6.10
  - @transcend-io/mcp-server-assessment@0.5.30
  - @transcend-io/mcp-server-consent@0.9.6
  - @transcend-io/mcp-server-discovery@0.5.30
  - @transcend-io/mcp-server-docs@0.4.1
  - @transcend-io/mcp-server-dsr@0.8.10
  - @transcend-io/mcp-server-inventory@0.7.10
  - @transcend-io/mcp-server-preferences@0.7.2
  - @transcend-io/mcp-server-workflows@0.5.30

## 0.16.1

### Patch Changes

- @transcend-io/mcp-server-admin@0.6.9
- @transcend-io/mcp-server-assessment@0.5.29
- @transcend-io/mcp-server-consent@0.9.5
- @transcend-io/mcp-server-discovery@0.5.29
- @transcend-io/mcp-server-dsr@0.8.9
- @transcend-io/mcp-server-inventory@0.7.9
- @transcend-io/mcp-server-preferences@0.7.1
- @transcend-io/mcp-server-workflows@0.5.29

## 0.16.0

### Minor Changes

- 557a80b: Rename the `docs_list` search argument from `keyword` to `query`, and tighten BM25 matching.

  `query` is what comparable search tools name this argument — Linear, Notion, and Datadog all use
  it — so the rename stops `docs_list` from being the one search tool in a caller's toolset that
  differs from the convention.

  Search now uses `tolerance: 0` and `threshold: 0.3`. Fuzzy matching cost accuracy on every set
  of a labeled benchmark, and a typo it "rescued" returned unrelated articles rather than the
  intended one. The threshold change leaves recall unchanged while cutting matches on a typical
  query from roughly 417 to 131, so the reported `totalCount` is a usable signal rather than
  close to the size of the corpus.

  The argument description now asks for the most distinctive terms rather than a whole sentence,
  since generic words match most articles and blur the ranking.

  Search returns 20 results rather than 10. On the same benchmark, targets that missed the top ten
  sat at a median rank of 16 and 19, so one page deeper lifts hit@k from 87% to 95% on title terms
  and 88% to 95% on natural questions, for roughly 434 extra tokens. There is deliberately no
  offset: almost nothing recoverable ranks past 30, and paging only helps a caller that knows it
  missed — at rank 16 the first ten results all look plausible, so the miss goes unnoticed and the
  page is never requested.

  `docs_list` also no longer answers an argument-less call with the whole catalog. It returns the
  seven documentation sections with their article counts — 540 characters against the roughly 69KB
  the full listing cost — which is a better answer to "what is documented" and makes the next call
  obvious. Listing a single section is capped at 50 articles, since the largest holds 125. Whenever
  results are withheld, the response now carries a note saying how many and what to change; a
  truncated response the caller cannot distinguish from a complete one is what made the previous
  behavior hard to notice. An unrecognized `section` is now an error naming the valid ones instead
  of an empty list that reads like "no such articles", and a `query` that is present but blank is
  an error rather than a silent fall-through to browsing — the caller asked to search, so answering
  with the section list and reporting success hides the fact that no search ran.

- 557a80b: Rank `docs_list` keyword results with in-process Orama BM25 over article bodies (not just titles) so queries like "session" can surface Consent Dashboard and telemetry docs (ZEL-8224).
- 557a80b: Reject arguments a tool never declared, instead of silently dropping them.

  Zod strips unknown keys by default, so a misspelled argument name parsed cleanly and the tool
  ran whatever it does with no arguments — while reporting success. An agent calling `docs_list`
  with `{ query: … }` instead of `{ keyword: … }` received the entire 417-article catalog as a
  successful result, and on a destructive tool the same slip performs the write without the
  fields the caller meant to send.

  `tools/call` now validates against a strict schema and refuses unrecognized arguments with a
  `VALIDATION_ERROR` that names both the rejected argument and the accepted ones, so an agent can
  correct itself in one retry.

  Confirmation-gated tools still accept `approvalToken` even on transports whose gate does not
  advertise it, so a replayed token reaches the gate and gets its own explanation rather than a
  bare unknown-argument error. The advertised input schema is unchanged.

### Patch Changes

- 2a6a955: Fixes a lot of Sombra tools
- Updated dependencies [557a80b]
- Updated dependencies [557a80b]
- Updated dependencies [2a6a955]
- Updated dependencies [2a6a955]
- Updated dependencies [557a80b]
  - @transcend-io/mcp-server-docs@0.4.0
  - @transcend-io/mcp-server-preferences@0.7.0
  - @transcend-io/mcp-server-assessment@0.5.28
  - @transcend-io/mcp-server-discovery@0.5.28
  - @transcend-io/mcp-server-inventory@0.7.8
  - @transcend-io/mcp-server-workflows@0.5.28
  - @transcend-io/mcp-server-consent@0.9.4
  - @transcend-io/mcp-server-admin@0.6.8
  - @transcend-io/mcp-server-base@1.8.0
  - @transcend-io/mcp-server-dsr@0.8.8

## 0.15.9

### Patch Changes

- 423a25b: Load real HTML in the docgen asset stub so MCP App views work with `defineUiResource` instead of being stubbed as empty strings.
- 5b97f8e: Add `MCP_SKIP_CONFIRMATION=1` to bypass server confirmation gates for local
  automation and accept-path testing. Gated tools still declare `confirmation`
  metadata; only runtime enforcement is skipped.
- Updated dependencies [5b97f8e]
  - @transcend-io/mcp-server-base@1.7.4
  - @transcend-io/mcp-server-admin@0.6.7
  - @transcend-io/mcp-server-assessment@0.5.27
  - @transcend-io/mcp-server-consent@0.9.3
  - @transcend-io/mcp-server-discovery@0.5.27
  - @transcend-io/mcp-server-docs@0.3.25
  - @transcend-io/mcp-server-dsr@0.8.7
  - @transcend-io/mcp-server-inventory@0.7.7
  - @transcend-io/mcp-server-preferences@0.6.7
  - @transcend-io/mcp-server-workflows@0.5.27

## 0.15.8

### Patch Changes

- befa05d: Fix for linter

## 0.15.7

### Patch Changes

- ef34d80: Decouple `destructiveHint` from server confirmation gates so consequential
  consent writes can require approval without marking them destructive to hosts.

  Gate `consent_set_preferences`, `preferences_upsert`, and
  `preferences_append_identifiers` behind human confirmation while keeping
  `destructiveHint: false`.

- Updated dependencies [ef34d80]
  - @transcend-io/mcp-server-base@1.7.3
  - @transcend-io/mcp-server-consent@0.9.2
  - @transcend-io/mcp-server-preferences@0.6.6
  - @transcend-io/mcp-server-admin@0.6.6
  - @transcend-io/mcp-server-assessment@0.5.26
  - @transcend-io/mcp-server-discovery@0.5.26
  - @transcend-io/mcp-server-docs@0.3.24
  - @transcend-io/mcp-server-dsr@0.8.6
  - @transcend-io/mcp-server-inventory@0.7.6
  - @transcend-io/mcp-server-workflows@0.5.26

## 0.15.6

### Patch Changes

- Updated dependencies [cef7025]
  - @transcend-io/mcp-server-consent@0.9.1

## 0.15.5

### Patch Changes

- 4c1b802: Add an MCP App view to `consent_get_inventory_stats` that renders cookie and
  data-flow triage counts.
- 656903e: Add a private shared widget kit for MCP App views and teach the view builder to
  include its Tailwind sources only when a consuming package opts in.
- Updated dependencies [4c1b802]
- Updated dependencies [656903e]
  - @transcend-io/mcp-server-consent@0.9.0
  - @transcend-io/mcp-server-base@1.7.2
  - @transcend-io/mcp-server-admin@0.6.5
  - @transcend-io/mcp-server-assessment@0.5.25
  - @transcend-io/mcp-server-discovery@0.5.25
  - @transcend-io/mcp-server-docs@0.3.23
  - @transcend-io/mcp-server-dsr@0.8.5
  - @transcend-io/mcp-server-inventory@0.7.5
  - @transcend-io/mcp-server-preferences@0.6.5
  - @transcend-io/mcp-server-workflows@0.5.25

## 0.15.4

### Patch Changes

- @transcend-io/mcp-server-admin@0.6.4
- @transcend-io/mcp-server-assessment@0.5.24
- @transcend-io/mcp-server-consent@0.8.4
- @transcend-io/mcp-server-discovery@0.5.24
- @transcend-io/mcp-server-dsr@0.8.4
- @transcend-io/mcp-server-inventory@0.7.4
- @transcend-io/mcp-server-preferences@0.6.4
- @transcend-io/mcp-server-workflows@0.5.24

## 0.15.3

### Patch Changes

- Updated dependencies [4aa92a1]
  - @transcend-io/mcp-server-base@1.7.1
  - @transcend-io/mcp-server-dsr@0.8.3
  - @transcend-io/mcp-server-admin@0.6.3
  - @transcend-io/mcp-server-assessment@0.5.23
  - @transcend-io/mcp-server-consent@0.8.3
  - @transcend-io/mcp-server-discovery@0.5.23
  - @transcend-io/mcp-server-docs@0.3.22
  - @transcend-io/mcp-server-inventory@0.7.3
  - @transcend-io/mcp-server-preferences@0.6.3
  - @transcend-io/mcp-server-workflows@0.5.23

## 0.15.2

### Patch Changes

- @transcend-io/mcp-server-admin@0.6.2
- @transcend-io/mcp-server-assessment@0.5.22
- @transcend-io/mcp-server-consent@0.8.2
- @transcend-io/mcp-server-discovery@0.5.22
- @transcend-io/mcp-server-dsr@0.8.2
- @transcend-io/mcp-server-inventory@0.7.2
- @transcend-io/mcp-server-preferences@0.6.2
- @transcend-io/mcp-server-workflows@0.5.22

## 0.15.1

### Patch Changes

- Updated dependencies [388ed26]
  - @transcend-io/mcp-server-dsr@0.8.1

## 0.15.0

### Minor Changes

- 732e769: Switch `dsr_submit` / `TranscendRestClient.submitDSR` to `POST /v1/data-subject-request-bulk`. Callers pass `workflowConfigId` instead of `type`/`subjectType`; the API derives those from the published workflow config. Returns a minimal summary (`id`, `status`, `type`, `subjectType`, `link`) for each created request. DSR OAuth scopes now include `ViewWorkflows` so clients can list published workflow configs for submit.
- 732e769: Remove `dsr_submit_on_behalf`. DSR creation goes solely through `dsr_submit` → customer-ingress REST (`POST /v1/data-subject-request`), where Sombra attests the subject server-side. The GraphQL `employeeMakeDataSubjectRequest` create path (without `dhEncrypted`) is no longer exposed as an MCP tool.

### Patch Changes

- Updated dependencies [732e769]
- Updated dependencies [732e769]
  - @transcend-io/mcp-server-base@1.7.0
  - @transcend-io/mcp-server-dsr@0.8.0
  - @transcend-io/mcp-server-admin@0.6.1
  - @transcend-io/mcp-server-assessment@0.5.21
  - @transcend-io/mcp-server-consent@0.8.1
  - @transcend-io/mcp-server-discovery@0.5.21
  - @transcend-io/mcp-server-docs@0.3.21
  - @transcend-io/mcp-server-inventory@0.7.1
  - @transcend-io/mcp-server-preferences@0.6.1
  - @transcend-io/mcp-server-workflows@0.5.21

## 0.14.0

### Minor Changes

- 3f81b5d: Add full Admin Users filter parity to `admin_list_users` (`text`, booleans, `teamIds`, scopes, last-login bounds, offset pagination, and orderBy).
- d00bd92: Require human confirmation before the highest-consequence tools run. `dsr_cancel`, `dsr_submit`, `dsr_submit_on_behalf`, `dsr_enrich_identifiers`, `preferences_delete`, `preferences_delete_identifiers` and `preferences_update_identifiers` now declare `confirmation`, so a person is asked before the handler runs and the call refuses if nobody can be.

  `dsr_submit`, `dsr_submit_on_behalf`, `dsr_enrich_identifiers` and `preferences_update_identifiers` also flip to `destructiveHint: true`. Gating a tool and annotating it non-destructive tells hosts two different things about the same call, so the gate requires the annotation to agree. All four earn it: submitting an ERASURE or opt-out request starts irreversible deletion across connected systems, and both identifier tools overwrite values that determine whose data a request or consent record resolves to.

  Five of the seven are `requireSombra` and so were already omitted from Agentic Assist. The two that are not, `dsr_cancel` and `dsr_submit_on_behalf`, are the only ones this newly puts behind a confirmation for HTTP callers.

- 2b82ee8: Add `inventory_write_category` to create or update Data Inventory data subcategories (ZEL-8169). Enrich `inventory_list_categories` to query `dataSubCategories` with ids, owners, teams, and optional text search.
- bd397d4: Add `inventory_write_data_silo` to create or update data systems in one MCP call (ZEL-8221). Create-by-integrationName always creates a new silo; update-by-id applies metadata without title upsert. Replaces `inventory_create_data_silo` and `inventory_update_data_silo`.
- 0e77676: Move the TRANSCEND_SCOPES catalog off `admin_create_api_key`'s tools/list descriptor onto compact `admin_list_scopes`, keeping runtime ScopeName validation on create. Cap every tool description at 700 characters and the umbrella tools/list JSON at 85k characters.

### Patch Changes

- d00bd92: `inventory_create_data_silo` now annotates `destructiveHint: false`. It adds a data-map entry and touches nothing existing, which is what the MCP spec calls an additive update; the previous `true` read as "this writes" rather than "this destroys". The neighbouring `inventory_update_data_silo` — which does overwrite existing metadata — was already `false`, so the pair had the asymmetry backwards.

  Hosts use `destructiveHint` to decide how loudly to warn before a call, so labelling a harmless create as destructive trains people to click through warnings and cheapens them on the tools that need them.

- 9263c9d: Readme adjustments
- 3f81b5d: Fix `admin_list_users` crashing when no filter is provided by sending `filterBy: {}` instead of letting `$filterBy` resolve to `null`.
- Updated dependencies [3f81b5d]
- Updated dependencies [d00bd92]
- Updated dependencies [bfd2b1a]
- Updated dependencies [d00bd92]
- Updated dependencies [3f81b5d]
- Updated dependencies [d00bd92]
- Updated dependencies [2b82ee8]
- Updated dependencies [bd397d4]
- Updated dependencies [bb8e59b]
- Updated dependencies [0e77676]
  - @transcend-io/mcp-server-admin@0.6.0
  - @transcend-io/mcp-server-base@1.6.0
  - @transcend-io/mcp-server-consent@0.8.0
  - @transcend-io/mcp-server-inventory@0.7.0
  - @transcend-io/mcp-server-preferences@0.6.0
  - @transcend-io/mcp-server-dsr@0.7.0
  - @transcend-io/mcp-server-assessment@0.5.20
  - @transcend-io/mcp-server-discovery@0.5.20
  - @transcend-io/mcp-server-docs@0.3.20
  - @transcend-io/mcp-server-workflows@0.5.20

## 0.13.0

### Minor Changes

- 9032822: **@transcend-io/mcp-server-base:** Renames a `ConfirmationPolicy` member shipped in 1.3.0. `ASK_OR_TOKEN` is now `ELICIT_OR_TOKEN`, and the new `ELICIT_ONLY` joins it. The enum names the mechanism that carries the question everywhere else in the package — `McpClientCapability.Elicitation`, `requestElicitation`, `elicitInput` — and was the one place calling it asking. Nothing in the product needs migrating, since the policy is how a transport tells the gate what it may do rather than anything a caller passes in, but an embedder that referenced `ConfirmationPolicy.AskOrToken` directly must update the name.

  Ask for confirmation over HTTP too, bound to the call that triggered it. This replaces the behavior described in 1.3.0, where the HTTP policy was `REFUSE` and every gated call refused: that made an agent platform read-only for gated tools. `ELICIT_ONLY` asks the user with no approval-token fallback and is what `transport: 'http'` now selects. Under it a form that cannot be bound to a call is not sent at all, and a host that cannot render one gets `CONFIRMATION_UNAVAILABLE` rather than a token, because the agent there sits on the far side of the transport and would be the one relaying it.

  `McpSession` now carries the `tools/call` a handler is serving, its JSON-RPC id and abort signal, and `requestElicitation` passes both to the host. Two things follow. Streamable HTTP routes an outbound message by `relatedRequestId` onto that call's own SSE stream, so the form reaches whoever made the call instead of the connection's shared stream, where it could surface in another user's turn; and if nothing is listening on the shared stream the SDK stores the event for replay and returns, so an undelivered form used to sit until the 10-minute timeout with no error logged anywhere. Binding also means abandoning the call tears the form down, which closes a real hazard: a client that gave up at its own tool timeout left the form on screen, and a yes clicked afterwards still resolved and ran the mutation into a call nobody was listening to.

  `canObtainApproval(gate, client)` reports whether a gated tool could actually be approved on a connection, and `tools/list` now withholds gated tools where it cannot: over HTTP from a client that did not declare form elicitation, and always from the in-process `ToolRegistry`. An agent shown a tool that refuses every call plans around it, calls it, and spends the turn on a refusal it can do nothing about. Withholding is for the model's benefit only — nothing in the protocol stops a client calling a tool it was never shown, so the gate still runs on every `tools/call` and remains the actual boundary.

  The trust assumption is worth stating plainly, since it changed. Over HTTP, whether a person is asked now rests on a capability the caller declared about itself. A client that declares form elicitation and then answers its own prompt has approved on the user's behalf, and nothing server-side can tell that apart from a person clicking yes. What the gate does enforce is that such a client asked at all, that the prompt went to the stream of the call it belongs to, and that no token is ever issued for the model to relay. Deployments fronting MCP with an agent platform should declare `elicitation: { form: {} }` only on paths where a person is actually present for the call, and never synthesize an answer on an unattended one.

  **@transcend-io/mcp:** `ToolRegistry.getToolList` no longer describes gated tools, since `executeTool` on that path can never confirm one.

### Patch Changes

- Updated dependencies [9032822]
  - @transcend-io/mcp-server-base@1.5.0
  - @transcend-io/mcp-server-admin@0.5.19
  - @transcend-io/mcp-server-assessment@0.5.19
  - @transcend-io/mcp-server-consent@0.7.1
  - @transcend-io/mcp-server-discovery@0.5.19
  - @transcend-io/mcp-server-docs@0.3.19
  - @transcend-io/mcp-server-dsr@0.6.4
  - @transcend-io/mcp-server-inventory@0.6.8
  - @transcend-io/mcp-server-preferences@0.5.19
  - @transcend-io/mcp-server-workflows@0.5.19

## 0.12.0

### Minor Changes

- c8df618: Add MCP prompts support to mcp-server-base (`prompts/list` and `prompts/get`), and ship three consent workflow prompts (`consent-triage`, `consent-research-tracker`, `consent-inspect-site`) on the consent and umbrella servers.

### Patch Changes

- Updated dependencies [c8df618]
  - @transcend-io/mcp-server-base@1.4.0
  - @transcend-io/mcp-server-consent@0.7.0
  - @transcend-io/mcp-server-admin@0.5.18
  - @transcend-io/mcp-server-assessment@0.5.18
  - @transcend-io/mcp-server-discovery@0.5.18
  - @transcend-io/mcp-server-docs@0.3.18
  - @transcend-io/mcp-server-dsr@0.6.3
  - @transcend-io/mcp-server-inventory@0.6.7
  - @transcend-io/mcp-server-preferences@0.5.18
  - @transcend-io/mcp-server-workflows@0.5.18

## 0.11.1

### Patch Changes

- @transcend-io/mcp-server-consent@0.6.17
- @transcend-io/mcp-server-admin@0.5.17
- @transcend-io/mcp-server-assessment@0.5.17
- @transcend-io/mcp-server-discovery@0.5.17
- @transcend-io/mcp-server-dsr@0.6.2
- @transcend-io/mcp-server-inventory@0.6.6
- @transcend-io/mcp-server-preferences@0.5.17
- @transcend-io/mcp-server-workflows@0.5.17
- @transcend-io/mcp-server-base@1.3.1
- @transcend-io/mcp-server-docs@0.3.17

## 0.11.0

### Minor Changes

- c787e9d: **@transcend-io/mcp-server-base:** Add a server-enforced confirmation gate. A tool declaring `confirmation: { hint }` on its `ToolDefinition` no longer reaches its handler until a human agrees. On a host that renders forms the gate asks through `elicitation/create`; on one that cannot it issues a single-use approval token bound to the tool, a hash of the arguments, and the caller's auth subject, which the agent replays after getting the user's agreement.

  How approval may be obtained is decided by the transport, not by the caller. `buildMcpServer` now requires `transport`, and over HTTP the policy is `REFUSE`: the caller there is another service rather than a person at a keyboard, so gated tools refuse every call with `CONFIRMATION_UNAVAILABLE` and point the user at the admin dashboard. The check happens before anything the client declared is consulted, because a declared elicitation capability is a claim by the party being gated — a client that says it renders forms and then answers its own prompt has approved on the user's behalf.

  Declaring the capability is also not a promise to honor the request. A host that errors, never answers within the timeout, or replies with a shape the SDK validates and rejects now falls through to the approval-token fallback rather than surfacing an opaque `MCP error`, and confirmation forms are given 10 minutes rather than the SDK's 60-second default, which used to cancel the request while the dialog was still on the user's screen.

  `expandToolsForClient` requires its gate argument for the same reason `transport` is required: a default would let a new serving path pick a confirmation policy it never considered.

  **@transcend-io/mcp:** `ToolRegistry.executeTool` now applies the gate rather than calling the registered handler directly, so an embedder driving the registry in-process refuses gated tools instead of running them unconfirmed.

### Patch Changes

- Updated dependencies [5819bc1]
- Updated dependencies [c787e9d]
  - @transcend-io/mcp-server-base@1.3.0
  - @transcend-io/mcp-server-admin@0.5.16
  - @transcend-io/mcp-server-assessment@0.5.16
  - @transcend-io/mcp-server-consent@0.6.16
  - @transcend-io/mcp-server-discovery@0.5.16
  - @transcend-io/mcp-server-docs@0.3.16
  - @transcend-io/mcp-server-dsr@0.6.1
  - @transcend-io/mcp-server-inventory@0.6.5
  - @transcend-io/mcp-server-preferences@0.5.16
  - @transcend-io/mcp-server-workflows@0.5.16

## 0.10.4

### Patch Changes

- 7d980a1: Expose DSR request assignees and connected-system owners through MCP so Agentic Assist can answer who owns approval bottlenecks and failed systems.

  `dsr_list` and `dsr_get_details` now return each request's assigned owners and teams. A new `dsr_list_request_data_silos` tool lists per-system processing status (including errors) with nested data-silo owners and teams, so bottleneck questions no longer hit a capability gap.

- Updated dependencies [4404c48]
- Updated dependencies [7d980a1]
  - @transcend-io/mcp-server-base@1.2.0
  - @transcend-io/mcp-server-dsr@0.6.0
  - @transcend-io/mcp-server-admin@0.5.15
  - @transcend-io/mcp-server-assessment@0.5.15
  - @transcend-io/mcp-server-consent@0.6.15
  - @transcend-io/mcp-server-discovery@0.5.15
  - @transcend-io/mcp-server-docs@0.3.15
  - @transcend-io/mcp-server-inventory@0.6.4
  - @transcend-io/mcp-server-preferences@0.5.15
  - @transcend-io/mcp-server-workflows@0.5.15

## 0.10.3

### Patch Changes

- Updated dependencies [26fadc4]
  - @transcend-io/mcp-server-base@1.1.1
  - @transcend-io/mcp-server-consent@0.6.14
  - @transcend-io/mcp-server-dsr@0.5.14
  - @transcend-io/mcp-server-inventory@0.6.3
  - @transcend-io/mcp-server-admin@0.5.14
  - @transcend-io/mcp-server-assessment@0.5.14
  - @transcend-io/mcp-server-discovery@0.5.14
  - @transcend-io/mcp-server-docs@0.3.14
  - @transcend-io/mcp-server-preferences@0.5.14
  - @transcend-io/mcp-server-workflows@0.5.14

## 0.10.2

### Patch Changes

- @transcend-io/mcp-server-admin@0.5.13
- @transcend-io/mcp-server-assessment@0.5.13
- @transcend-io/mcp-server-consent@0.6.13
- @transcend-io/mcp-server-discovery@0.5.13
- @transcend-io/mcp-server-dsr@0.5.13
- @transcend-io/mcp-server-inventory@0.6.2
- @transcend-io/mcp-server-preferences@0.5.13
- @transcend-io/mcp-server-workflows@0.5.13

## 0.10.1

### Patch Changes

- @transcend-io/mcp-server-admin@0.5.12
- @transcend-io/mcp-server-assessment@0.5.12
- @transcend-io/mcp-server-consent@0.6.12
- @transcend-io/mcp-server-discovery@0.5.12
- @transcend-io/mcp-server-dsr@0.5.12
- @transcend-io/mcp-server-inventory@0.6.1
- @transcend-io/mcp-server-preferences@0.5.12
- @transcend-io/mcp-server-workflows@0.5.12

## 0.10.0

### Minor Changes

- 2faaff6: Add `inventory_update_or_create_data_point` for field-level purpose of processing assignments (ZEL-8168).
- 5b239dc: Improve inventory MCP DX: split data-silo create into catalog `integrationName` + optional display `title`/`description`, add `text` (and silo `titles`) list filters, and stop fabricating datapoint timestamps.
- 5b239dc: Add `inventory_list_catalog_integrations` so agents can search the Transcend catalog for valid `integrationName` values before creating a data silo.
- 6293072: Add processing purpose list/write MCP tools and expand `inventory_update_data_silo` for Data Systems fields (ZEL-8168 stack).
- daffc18: Enrich inventory MCP read tools with silo vendor/purposes/owners metadata, datapoint filtering, vendor field detail, and subcategory normalization; add `inventory_list_business_entities` and `inventory_list_data_subjects` (ZEL-8168 stack PR1).
- dc9ab41: Add `inventory_write_vendor` MCP tool to create/update vendors in Data Inventory (ZEL-8168 stack).

### Patch Changes

- 5b239dc: Tool copy changes
- 5b239dc: Small type adjustment to Datapoint
- Updated dependencies [2faaff6]
- Updated dependencies [5b239dc]
- Updated dependencies [5b239dc]
- Updated dependencies [6293072]
- Updated dependencies [daffc18]
- Updated dependencies [dc9ab41]
- Updated dependencies [5b239dc]
- Updated dependencies [97fa941]
- Updated dependencies [5b239dc]
- Updated dependencies [80d9f9e]
  - @transcend-io/mcp-server-inventory@0.6.0
  - @transcend-io/mcp-server-base@1.1.0
  - @transcend-io/mcp-server-admin@0.5.11
  - @transcend-io/mcp-server-assessment@0.5.11
  - @transcend-io/mcp-server-consent@0.6.11
  - @transcend-io/mcp-server-dsr@0.5.11
  - @transcend-io/mcp-server-preferences@0.5.11
  - @transcend-io/mcp-server-workflows@0.5.11
  - @transcend-io/mcp-server-discovery@0.5.11
  - @transcend-io/mcp-server-docs@0.3.13

## 0.9.4

### Patch Changes

- @transcend-io/mcp-server-base@1.0.0
- @transcend-io/mcp-server-admin@0.5.10
- @transcend-io/mcp-server-assessment@0.5.10
- @transcend-io/mcp-server-consent@0.6.10
- @transcend-io/mcp-server-discovery@0.5.10
- @transcend-io/mcp-server-docs@0.3.12
- @transcend-io/mcp-server-dsr@0.5.10
- @transcend-io/mcp-server-inventory@0.5.10
- @transcend-io/mcp-server-preferences@0.5.10
- @transcend-io/mcp-server-workflows@0.5.10

## 0.9.3

### Patch Changes

- Updated dependencies [f6ca084]
- Updated dependencies [66e641e]
  - @transcend-io/mcp-server-base@0.14.0
  - @transcend-io/mcp-server-admin@0.5.9
  - @transcend-io/mcp-server-assessment@0.5.9
  - @transcend-io/mcp-server-consent@0.6.9
  - @transcend-io/mcp-server-discovery@0.5.9
  - @transcend-io/mcp-server-docs@0.3.11
  - @transcend-io/mcp-server-dsr@0.5.9
  - @transcend-io/mcp-server-inventory@0.5.9
  - @transcend-io/mcp-server-preferences@0.5.9
  - @transcend-io/mcp-server-workflows@0.5.9

## 0.9.2

### Patch Changes

- @transcend-io/mcp-server-admin@0.5.8
- @transcend-io/mcp-server-assessment@0.5.8
- @transcend-io/mcp-server-consent@0.6.8
- @transcend-io/mcp-server-discovery@0.5.8
- @transcend-io/mcp-server-dsr@0.5.8
- @transcend-io/mcp-server-inventory@0.5.8
- @transcend-io/mcp-server-preferences@0.5.8
- @transcend-io/mcp-server-workflows@0.5.8

## 0.9.1

### Patch Changes

- 6d2b56d: Publish sourcemaps that reference their sources rather than embedding them, taking the maps across these packages from roughly 817 KB to 174 KB.

  Stack traces keep their mapped TypeScript positions; what is lost is the surrounding code frame, and only where the sources are not on disk. A fair trade for a server a host launches as a subprocess, and the reason this is scoped to the MCP packages rather than set for every published library.

- Updated dependencies [4bc21f7]
- Updated dependencies [e127dfc]
- Updated dependencies [f3ce7dc]
- Updated dependencies [6d2b56d]
  - @transcend-io/mcp-server-base@0.13.0
  - @transcend-io/mcp-server-admin@0.5.7
  - @transcend-io/mcp-server-assessment@0.5.7
  - @transcend-io/mcp-server-consent@0.6.7
  - @transcend-io/mcp-server-discovery@0.5.7
  - @transcend-io/mcp-server-docs@0.3.10
  - @transcend-io/mcp-server-dsr@0.5.7
  - @transcend-io/mcp-server-inventory@0.5.7
  - @transcend-io/mcp-server-preferences@0.5.7
  - @transcend-io/mcp-server-workflows@0.5.7

## 0.9.0

### Minor Changes

- 1b93859: Serve `ui://` HTML resources and resolve tools to a per-capability variant, so one tool definition can return plain text to a scripted client, a form to a host that supports elicitation, and an interactive view to a host that supports MCP Apps (SEP-1865).

  `defineToolWithCapabilities` declares the variants; `buildMcpServer` resolves them per connection and registers `resources/list` and `resources/read` for any bound views. Tools carry a `_meta.ui.resourceUri` binding, emitted in both the canonical nested and deprecated flat forms because hosts shipped against the earlier draft still read the flat key. App-only tools stay callable through `tools/call` while being hidden from `tools/list`, so a view can reach its own helpers without cluttering the model's tool set.

  For a server with no views nothing changes on the wire: the `resources` capability is only declared when at least one `ui://` resource exists, so those handshakes stay byte-identical.

### Patch Changes

- Updated dependencies [1b93859]
- Updated dependencies [1b93859]
- Updated dependencies [1b93859]
- Updated dependencies [c166809]
- Updated dependencies [1b93859]
  - @transcend-io/mcp-server-base@0.12.0
  - @transcend-io/mcp-server-admin@0.5.6
  - @transcend-io/mcp-server-assessment@0.5.6
  - @transcend-io/mcp-server-consent@0.6.6
  - @transcend-io/mcp-server-discovery@0.5.6
  - @transcend-io/mcp-server-docs@0.3.9
  - @transcend-io/mcp-server-dsr@0.5.6
  - @transcend-io/mcp-server-inventory@0.5.6
  - @transcend-io/mcp-server-preferences@0.5.6
  - @transcend-io/mcp-server-workflows@0.5.6

## 0.8.3

### Patch Changes

- Updated dependencies [6932df1]
  - @transcend-io/mcp-server-base@0.11.0
  - @transcend-io/mcp-server-admin@0.5.5
  - @transcend-io/mcp-server-assessment@0.5.5
  - @transcend-io/mcp-server-consent@0.6.5
  - @transcend-io/mcp-server-discovery@0.5.5
  - @transcend-io/mcp-server-docs@0.3.8
  - @transcend-io/mcp-server-dsr@0.5.5
  - @transcend-io/mcp-server-inventory@0.5.5
  - @transcend-io/mcp-server-preferences@0.5.5
  - @transcend-io/mcp-server-workflows@0.5.5

## 0.8.2

### Patch Changes

- @transcend-io/mcp-server-admin@0.5.4
- @transcend-io/mcp-server-assessment@0.5.4
- @transcend-io/mcp-server-consent@0.6.4
- @transcend-io/mcp-server-discovery@0.5.4
- @transcend-io/mcp-server-dsr@0.5.4
- @transcend-io/mcp-server-inventory@0.5.4
- @transcend-io/mcp-server-preferences@0.5.4
- @transcend-io/mcp-server-workflows@0.5.4

## 0.8.1

### Patch Changes

- @transcend-io/mcp-server-admin@0.5.3
- @transcend-io/mcp-server-assessment@0.5.3
- @transcend-io/mcp-server-consent@0.6.3
- @transcend-io/mcp-server-discovery@0.5.3
- @transcend-io/mcp-server-dsr@0.5.3
- @transcend-io/mcp-server-inventory@0.5.3
- @transcend-io/mcp-server-preferences@0.5.3
- @transcend-io/mcp-server-workflows@0.5.3

## 0.8.0

### Minor Changes

- c00f3c5: Serve `ui://` HTML resources and resolve tools to a per-capability variant, so one tool definition can return plain text to a scripted client, a form to a host that supports elicitation, and an interactive view to a host that supports MCP Apps (SEP-1865).

  `defineToolWithCapabilities` declares the variants; `buildMcpServer` resolves them per connection and registers `resources/list` and `resources/read` for any bound views. Tools carry a `_meta.ui.resourceUri` binding, emitted in both the canonical nested and deprecated flat forms because hosts shipped against the earlier draft still read the flat key. App-only tools stay callable through `tools/call` while being hidden from `tools/list`, so a view can reach its own helpers without cluttering the model's tool set.

  For a server with no views nothing changes on the wire: the `resources` capability is only declared when at least one `ui://` resource exists, so those handshakes stay byte-identical.

### Patch Changes

- Updated dependencies [8034d59]
- Updated dependencies [c00f3c5]
  - @transcend-io/mcp-server-base@0.10.0
  - @transcend-io/mcp-server-admin@0.5.2
  - @transcend-io/mcp-server-assessment@0.5.2
  - @transcend-io/mcp-server-consent@0.6.2
  - @transcend-io/mcp-server-discovery@0.5.2
  - @transcend-io/mcp-server-dsr@0.5.2
  - @transcend-io/mcp-server-inventory@0.5.2
  - @transcend-io/mcp-server-preferences@0.5.2
  - @transcend-io/mcp-server-workflows@0.5.2
  - @transcend-io/mcp-server-docs@0.3.7

## 0.7.1

### Patch Changes

- Updated dependencies [c65d41e]
  - @transcend-io/mcp-server-base@0.9.0
  - @transcend-io/mcp-server-admin@0.5.1
  - @transcend-io/mcp-server-assessment@0.5.1
  - @transcend-io/mcp-server-consent@0.6.1
  - @transcend-io/mcp-server-discovery@0.5.1
  - @transcend-io/mcp-server-dsr@0.5.1
  - @transcend-io/mcp-server-inventory@0.5.1
  - @transcend-io/mcp-server-preferences@0.5.1
  - @transcend-io/mcp-server-workflows@0.5.1
  - @transcend-io/mcp-server-docs@0.3.6

## 0.7.0

### Minor Changes

- 637b357: Enables sombra integration with mcp

### Patch Changes

- cf74715: enforce orgs mcp x sombra setting
- 29821b9: Adds condition sombra header and lazy load the customers sombra url
- fb24b96: Adds sombra metadata to tools
- Updated dependencies [29821b9]
- Updated dependencies [cf74715]
- Updated dependencies [29821b9]
- Updated dependencies [fb24b96]
- Updated dependencies [637b357]
  - @transcend-io/mcp-server-consent@0.6.0
  - @transcend-io/mcp-server-preferences@0.5.0
  - @transcend-io/mcp-server-assessment@0.5.0
  - @transcend-io/mcp-server-discovery@0.5.0
  - @transcend-io/mcp-server-inventory@0.5.0
  - @transcend-io/mcp-server-workflows@0.5.0
  - @transcend-io/mcp-server-admin@0.5.0
  - @transcend-io/mcp-server-base@0.8.0
  - @transcend-io/mcp-server-dsr@0.5.0
  - @transcend-io/mcp-server-docs@0.3.5

## 0.6.13

### Patch Changes

- @transcend-io/mcp-server-admin@0.4.13
- @transcend-io/mcp-server-assessment@0.4.13
- @transcend-io/mcp-server-consent@0.5.1
- @transcend-io/mcp-server-discovery@0.4.13
- @transcend-io/mcp-server-dsr@0.4.13
- @transcend-io/mcp-server-inventory@0.4.13
- @transcend-io/mcp-server-preferences@0.4.13
- @transcend-io/mcp-server-workflows@0.4.13

## 0.6.12

### Patch Changes

- Updated dependencies [ac7537b]
  - @transcend-io/mcp-server-consent@0.5.0
  - @transcend-io/mcp-server-admin@0.4.12
  - @transcend-io/mcp-server-assessment@0.4.12
  - @transcend-io/mcp-server-discovery@0.4.12
  - @transcend-io/mcp-server-dsr@0.4.12
  - @transcend-io/mcp-server-inventory@0.4.12
  - @transcend-io/mcp-server-preferences@0.4.12
  - @transcend-io/mcp-server-workflows@0.4.12

## 0.6.11

### Patch Changes

- @transcend-io/mcp-server-admin@0.4.11
- @transcend-io/mcp-server-assessment@0.4.11
- @transcend-io/mcp-server-consent@0.4.12
- @transcend-io/mcp-server-discovery@0.4.11
- @transcend-io/mcp-server-dsr@0.4.11
- @transcend-io/mcp-server-inventory@0.4.11
- @transcend-io/mcp-server-preferences@0.4.11
- @transcend-io/mcp-server-workflows@0.4.11

## 0.6.10

### Patch Changes

- Updated dependencies [e410109]
  - @transcend-io/mcp-server-base@0.7.0
  - @transcend-io/mcp-server-admin@0.4.10
  - @transcend-io/mcp-server-assessment@0.4.10
  - @transcend-io/mcp-server-consent@0.4.11
  - @transcend-io/mcp-server-discovery@0.4.10
  - @transcend-io/mcp-server-docs@0.3.4
  - @transcend-io/mcp-server-dsr@0.4.10
  - @transcend-io/mcp-server-inventory@0.4.10
  - @transcend-io/mcp-server-preferences@0.4.10
  - @transcend-io/mcp-server-workflows@0.4.10

## 0.6.9

### Patch Changes

- Updated dependencies [3f41944]
  - @transcend-io/mcp-server-base@0.6.2
  - @transcend-io/mcp-server-admin@0.4.9
  - @transcend-io/mcp-server-assessment@0.4.9
  - @transcend-io/mcp-server-consent@0.4.10
  - @transcend-io/mcp-server-discovery@0.4.9
  - @transcend-io/mcp-server-docs@0.3.3
  - @transcend-io/mcp-server-dsr@0.4.9
  - @transcend-io/mcp-server-inventory@0.4.9
  - @transcend-io/mcp-server-preferences@0.4.9
  - @transcend-io/mcp-server-workflows@0.4.9

## 0.6.8

### Patch Changes

- @transcend-io/mcp-server-admin@0.4.8
- @transcend-io/mcp-server-assessment@0.4.8
- @transcend-io/mcp-server-consent@0.4.9
- @transcend-io/mcp-server-discovery@0.4.8
- @transcend-io/mcp-server-dsr@0.4.8
- @transcend-io/mcp-server-inventory@0.4.8
- @transcend-io/mcp-server-preferences@0.4.8
- @transcend-io/mcp-server-workflows@0.4.8

## 0.6.7

### Patch Changes

- @transcend-io/mcp-server-admin@0.4.7
- @transcend-io/mcp-server-assessment@0.4.7
- @transcend-io/mcp-server-consent@0.4.8
- @transcend-io/mcp-server-discovery@0.4.7
- @transcend-io/mcp-server-dsr@0.4.7
- @transcend-io/mcp-server-inventory@0.4.7
- @transcend-io/mcp-server-preferences@0.4.7
- @transcend-io/mcp-server-workflows@0.4.7

## 0.6.6

### Patch Changes

- @transcend-io/mcp-server-admin@0.4.6
- @transcend-io/mcp-server-assessment@0.4.6
- @transcend-io/mcp-server-consent@0.4.7
- @transcend-io/mcp-server-discovery@0.4.6
- @transcend-io/mcp-server-dsr@0.4.6
- @transcend-io/mcp-server-inventory@0.4.6
- @transcend-io/mcp-server-preferences@0.4.6
- @transcend-io/mcp-server-workflows@0.4.6

## 0.6.5

### Patch Changes

- @transcend-io/mcp-server-consent@0.4.6
- @transcend-io/mcp-server-admin@0.4.5
- @transcend-io/mcp-server-assessment@0.4.5
- @transcend-io/mcp-server-discovery@0.4.5
- @transcend-io/mcp-server-dsr@0.4.5
- @transcend-io/mcp-server-inventory@0.4.5
- @transcend-io/mcp-server-preferences@0.4.5
- @transcend-io/mcp-server-workflows@0.4.5

## 0.6.4

### Patch Changes

- Updated dependencies [212568a]
  - @transcend-io/mcp-server-docs@0.3.2
  - @transcend-io/mcp-server-consent@0.4.5
  - @transcend-io/mcp-server-admin@0.4.4
  - @transcend-io/mcp-server-assessment@0.4.4
  - @transcend-io/mcp-server-discovery@0.4.4
  - @transcend-io/mcp-server-dsr@0.4.4
  - @transcend-io/mcp-server-inventory@0.4.4
  - @transcend-io/mcp-server-preferences@0.4.4
  - @transcend-io/mcp-server-workflows@0.4.4

## 0.6.3

### Patch Changes

- cbe9d3a: Update links in the readmes
- Updated dependencies [cbe9d3a]
  - @transcend-io/mcp-server-preferences@0.4.3
  - @transcend-io/mcp-server-assessment@0.4.3
  - @transcend-io/mcp-server-discovery@0.4.3
  - @transcend-io/mcp-server-inventory@0.4.3
  - @transcend-io/mcp-server-workflows@0.4.3
  - @transcend-io/mcp-server-consent@0.4.4
  - @transcend-io/mcp-server-admin@0.4.3
  - @transcend-io/mcp-server-base@0.6.1
  - @transcend-io/mcp-server-dsr@0.4.3
  - @transcend-io/mcp-server-docs@0.3.1

## 0.6.2

### Patch Changes

- @transcend-io/mcp-server-consent@0.4.3

## 0.6.1

### Patch Changes

- 02bab58: Rename docs MCP tools to match domain-server naming: `transcend_docs_list` → `docs_list`, `transcend_docs_fetch` → `docs_fetch`. Update umbrella server initialize instructions accordingly.
- Updated dependencies [02bab58]
  - @transcend-io/mcp-server-docs@0.3.0

## 0.6.0

### Minor Changes

- a2b1e8b: Wire documentation lookup tools into the unified umbrella MCP server.

### Patch Changes

- 8fb4627: **@transcend-io/mcp-server-base:** Add per-tool `requireAuth` (call time) and `requireStartupAuth` on `createMCPServer` (boot). Add optional MCP initialize `instructions` on `buildMcpServer`, plus `resolveStdioStartupAuthOptional` for servers that include public tools.

  **@transcend-io/mcp-server-docs:** Docs tools set `requireAuth: false` so they skip lazy OAuth. Standalone CLI uses `requireStartupAuth: false` (no API key or OAuth at startup). Remove unused docs OAuth scopes.

  **@transcend-io/mcp:** Umbrella server uses optional startup auth, registers docs tools first, and ships initialize instructions guiding agents to `transcend_docs_list` / `transcend_docs_fetch` before org-specific API tools. Read CLI version from `package.json`.

  **Domain MCP servers:** Read CLI version from `package.json` instead of a hardcoded value.

- Updated dependencies [8fb4627]
  - @transcend-io/mcp-server-base@0.6.0
  - @transcend-io/mcp-server-docs@0.2.2
  - @transcend-io/mcp-server-admin@0.4.2
  - @transcend-io/mcp-server-assessment@0.4.2
  - @transcend-io/mcp-server-consent@0.4.2
  - @transcend-io/mcp-server-discovery@0.4.2
  - @transcend-io/mcp-server-dsr@0.4.2
  - @transcend-io/mcp-server-inventory@0.4.2
  - @transcend-io/mcp-server-preferences@0.4.2
  - @transcend-io/mcp-server-workflows@0.4.2

## 0.5.1

### Patch Changes

- @transcend-io/mcp-server-admin@0.4.1
- @transcend-io/mcp-server-assessment@0.4.1
- @transcend-io/mcp-server-consent@0.4.1
- @transcend-io/mcp-server-discovery@0.4.1
- @transcend-io/mcp-server-dsr@0.4.1
- @transcend-io/mcp-server-inventory@0.4.1
- @transcend-io/mcp-server-preferences@0.4.1
- @transcend-io/mcp-server-workflows@0.4.1

## 0.5.0

### Minor Changes

- 8240631: Updates docs to direct users in integrating mcp with oauth
- 6a48672: Adopt typed `graphql()` operations across every MCP server, plus tool input
  parameter cleanups that surfaced during the migration.

  Schema-level changes:
  - All hand-written GraphQL strings are replaced with `graphql()`-tagged
    `TypedDocumentNode`s generated from the committed `schema.graphql`. Any
    drift between the consumer operation and the staging schema now fails
    `tsc` instead of slipping through to a runtime error.
  - `admin_create_api_key` returns the same shape (`apiKey`, `token`,
    `warning`, `message`), but the underlying mutation has been corrected to
    match the schema's `CreatedApiKey` payload.
  - `workflows_update_config` is split into a mutation followed by a
    follow-up `workflowConfig` read because `UpdateWorkflowConfigPayload`
    only exposes `success`/`clientMutationId`. The tool no longer accepts
    `show_in_privacy_center`; the GraphQL API does not expose that field.
  - `inventory_list_data_silos` no longer requests `DataSilo.updatedAt`
    (not present on the type).

  Tool input parameter renames (BREAKING — every tool input is now
  camelCase). Tool _names_ are unchanged. The full list of renamed fields:
  - `assessment_id` → `assessmentId`
  - `assessment_section_ids` → `assessmentSectionIds`
  - `assessment_question_id` → `assessmentQuestionId`
  - `assessment_answer_ids` → `assessmentAnswerIds`
  - `assessment_answer_values` → `assessmentAnswerValues`
  - `assessment_group_id` → `assessmentGroupId`
  - `assessment_name` → `assessmentName`
  - `template_id` → `templateId`
  - `reviewer_ids` → `reviewerIds`
  - `due_date` → `dueDate`
  - `assignee_ids` → `assigneeIds`
  - `assignee_emails` → `assigneeEmails`
  - `external_assignee_emails` → `externalAssigneeEmails`
  - `submit_for_review` → `submitForReview`
  - `tracking_purposes` → `trackingPurposes`
  - `is_junk` → `isJunk`
  - `data_flows` → `dataFlows`
  - `show_zero_activity` → `showZeroActivity`
  - `order_field` → `orderField`
  - `order_direction` → `orderDirection`
  - `data_silo_id` → `dataSiloId`
  - `data_point_id` → `dataPointId`
  - `scan_id` → `scanId`
  - `entity_types` → `entityTypes`
  - `request_id` → `requestId`
  - `profile_ids` → `profileIds`
  - `data_silos` → `dataSilos` (admin_create_api_key)
  - `workflow_config_id` → `workflowConfigId`
  - `user_id` → `userId`
  - `show_in_privacy_center` (removed; not in schema)

  Removed tools:
  - `discovery_start_scan` and `discovery_get_scan` are removed. They called
    `startClassificationScan` / `classificationScan(id:)`, which do not exist
    in Transcend's GraphQL schema, so they could only ever fail at runtime.

  `defineTool` now recursively rejects any input field (at any nesting depth)
  that is missing a meaningful Zod description, and a repo-wide
  `scripts/check-mcp-descriptions.test.ts` audit enforces the same in CI.

### Patch Changes

- b1d1f0b: Adds oauth flow to browser and callback html
- 20e0336: Adds the ability to call either prod region api
- d00a847: Integrates mcp packages with oauth flow
- Updated dependencies [f04564e]
- Updated dependencies [b4b7c81]
- Updated dependencies [20e0336]
- Updated dependencies [b1d1f0b]
- Updated dependencies [8240631]
- Updated dependencies [d00a847]
- Updated dependencies [6a48672]
- Updated dependencies [6a48672]
  - @transcend-io/mcp-server-base@0.5.0
  - @transcend-io/mcp-server-preferences@0.4.0
  - @transcend-io/mcp-server-assessment@0.4.0
  - @transcend-io/mcp-server-discovery@0.4.0
  - @transcend-io/mcp-server-inventory@0.4.0
  - @transcend-io/mcp-server-workflows@0.4.0
  - @transcend-io/mcp-server-consent@0.4.0
  - @transcend-io/mcp-server-admin@0.4.0
  - @transcend-io/mcp-server-dsr@0.4.0

## 0.4.23

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.19
- @transcend-io/mcp-server-assessment@0.3.20
- @transcend-io/mcp-server-consent@0.3.6
- @transcend-io/mcp-server-dsr@0.3.20

## 0.4.22

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.18
- @transcend-io/mcp-server-assessment@0.3.19
- @transcend-io/mcp-server-consent@0.3.5
- @transcend-io/mcp-server-dsr@0.3.19

## 0.4.21

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.17
- @transcend-io/mcp-server-assessment@0.3.18
- @transcend-io/mcp-server-consent@0.3.4
- @transcend-io/mcp-server-dsr@0.3.18

## 0.4.20

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.16
- @transcend-io/mcp-server-assessment@0.3.17
- @transcend-io/mcp-server-consent@0.3.3
- @transcend-io/mcp-server-dsr@0.3.17

## 0.4.19

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.15
- @transcend-io/mcp-server-assessment@0.3.16
- @transcend-io/mcp-server-consent@0.3.2
- @transcend-io/mcp-server-dsr@0.3.16

## 0.4.18

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.14
- @transcend-io/mcp-server-assessment@0.3.15
- @transcend-io/mcp-server-consent@0.3.1
- @transcend-io/mcp-server-dsr@0.3.15

## 0.4.17

### Patch Changes

- c14ba60: Add consent analytics MCP tools (`consent_get_aggregate_analytics`, `consent_get_timeseries_analytics`, `consent_get_analytics_data`) backed by new SDK airgap bundle analytics fetchers and consent analytics enums in privacy-types. Rename `consent_get_triage_stats` to `consent_get_inventory_stats` to clarify it returns inventory counts, not site analytics.
- Updated dependencies [c14ba60]
  - @transcend-io/mcp-server-consent@0.3.0
  - @transcend-io/mcp-server-admin@0.3.13
  - @transcend-io/mcp-server-assessment@0.3.14
  - @transcend-io/mcp-server-dsr@0.3.14

## 0.4.16

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.12
- @transcend-io/mcp-server-assessment@0.3.13
- @transcend-io/mcp-server-consent@0.2.16
- @transcend-io/mcp-server-dsr@0.3.13

## 0.4.15

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.11
- @transcend-io/mcp-server-assessment@0.3.12
- @transcend-io/mcp-server-consent@0.2.15
- @transcend-io/mcp-server-dsr@0.3.12

## 0.4.14

### Patch Changes

- @transcend-io/mcp-server-consent@0.2.14

## 0.4.13

### Patch Changes

- Updated dependencies [ec9f959]
  - @transcend-io/mcp-server-inventory@0.3.7

## 0.4.12

### Patch Changes

- Updated dependencies [6d32f5e]
- Updated dependencies [85f24d0]
  - @transcend-io/mcp-server-admin@0.3.10
  - @transcend-io/mcp-server-inventory@0.3.6
  - @transcend-io/mcp-server-base@0.4.5
  - @transcend-io/mcp-server-assessment@0.3.11
  - @transcend-io/mcp-server-consent@0.2.13
  - @transcend-io/mcp-server-dsr@0.3.11
  - @transcend-io/mcp-server-discovery@0.3.6
  - @transcend-io/mcp-server-preferences@0.3.6
  - @transcend-io/mcp-server-workflows@0.3.6

## 0.4.11

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.9
- @transcend-io/mcp-server-assessment@0.3.10
- @transcend-io/mcp-server-consent@0.2.12
- @transcend-io/mcp-server-dsr@0.3.10

## 0.4.10

### Patch Changes

- 467109b: Return canonical `app.transcend.io` deep links from assessment tools so MCP
  clients (Claude Desktop, Cursor, etc.) stop fabricating 404 URLs like
  `/privacy-requests/assessments/:id`.
  - `assessments_create`, `assessments_get`, `assessments_update`,
    `assessments_submit_response`, and `assessments_list` now include a single
    `url` field in their result payloads, always pointing at the form's
    read-only response page (`/assessments/forms/{id}/response`) — the same
    destination as the dashboard's "View Responses" row action, which works
    for any user with assessment view scope.
  - `assessments_create_group` and `assessments_list_groups` include a
    `groupUrl` (`/assessments/groups/{id}`).
  - Per-assessment tools intentionally do **not** return `groupUrl` as a
    sibling of `url`. When both were exposed, downstream LLM clients reliably
    surfaced `groupUrl` over `url` and every clicked link ended up at the
    parent group instead of the specific assessment. Group navigation lives
    on the dedicated group tools above.
  - The fillable `/assessments/forms/{id}/view` route is also intentionally
    not surfaced — it 404s for anyone who isn't the form's assignee, which
    the MCP can't verify.
  - Tool `description`s now instruct the model to surface the returned `url`
    / `groupUrl` verbatim instead of constructing URLs from raw IDs.
  - `ToolClients` gains a `dashboardUrl` field (always
    `https://app.transcend.io` in production) plus a new
    `DEFAULT_DASHBOARD_URL` export from `@transcend-io/mcp-server-base`.
  - New optional `TRANSCEND_DASHBOARD_URL` env var overrides the dashboard
    base URL for testing against staging or local dashboards. Unset in
    production so we fall through to the canonical `app.transcend.io`.
  - `assessmentGroupId` is now surfaced on the `Assessment` type via the
    underlying GraphQL queries, so callers can still navigate from a specific
    assessment to its parent group via the group tools.
  - Standalone server CLIs (`mcp-server-admin`, `mcp-server-discovery`,
    `mcp-server-dsr`, `mcp-server-inventory`, `mcp-server-preferences`,
    `mcp-server-workflows`) were updated to accept the new `dashboardUrl`
    field on `CreateClientsArgs`. Runtime behavior is unchanged for everything
    except the assessment server, which now uses it to build deep links.

  Fixes ZEL-7538.

- Updated dependencies [467109b]
  - @transcend-io/mcp-server-assessment@0.3.9
  - @transcend-io/mcp-server-base@0.4.4
  - @transcend-io/mcp-server-admin@0.3.8
  - @transcend-io/mcp-server-discovery@0.3.5
  - @transcend-io/mcp-server-dsr@0.3.9
  - @transcend-io/mcp-server-inventory@0.3.5
  - @transcend-io/mcp-server-preferences@0.3.5
  - @transcend-io/mcp-server-workflows@0.3.5
  - @transcend-io/mcp-server-consent@0.2.11

## 0.4.9

### Patch Changes

- ed322d2: Adjust readme to clarify api key requirements
- Updated dependencies [ed322d2]
  - @transcend-io/mcp-server-preferences@0.3.4
  - @transcend-io/mcp-server-assessment@0.3.8
  - @transcend-io/mcp-server-discovery@0.3.4
  - @transcend-io/mcp-server-inventory@0.3.4
  - @transcend-io/mcp-server-workflows@0.3.4
  - @transcend-io/mcp-server-consent@0.2.10
  - @transcend-io/mcp-server-admin@0.3.7
  - @transcend-io/mcp-server-base@0.4.3
  - @transcend-io/mcp-server-dsr@0.3.8

## 0.4.8

### Patch Changes

- Updated dependencies [3cb3a63]
  - @transcend-io/mcp-server-dsr@0.3.7

## 0.4.7

### Patch Changes

- Updated dependencies [644c65a]
  - @transcend-io/mcp-server-assessment@0.3.7
  - @transcend-io/mcp-server-consent@0.2.9

## 0.4.6

### Patch Changes

- @transcend-io/mcp-server-consent@0.2.8

## 0.4.5

### Patch Changes

- Updated dependencies [a9634e4]
  - @transcend-io/mcp-server-base@0.4.2
  - @transcend-io/mcp-server-admin@0.3.6
  - @transcend-io/mcp-server-assessment@0.3.6
  - @transcend-io/mcp-server-consent@0.2.7
  - @transcend-io/mcp-server-discovery@0.3.3
  - @transcend-io/mcp-server-dsr@0.3.6
  - @transcend-io/mcp-server-inventory@0.3.3
  - @transcend-io/mcp-server-preferences@0.3.3
  - @transcend-io/mcp-server-workflows@0.3.3

## 0.4.4

### Patch Changes

- Updated dependencies [a33cfa5]
- Updated dependencies [a33cfa5]
  - @transcend-io/mcp-server-base@0.4.1
  - @transcend-io/mcp-server-admin@0.3.5
  - @transcend-io/mcp-server-assessment@0.3.5
  - @transcend-io/mcp-server-consent@0.2.6
  - @transcend-io/mcp-server-discovery@0.3.2
  - @transcend-io/mcp-server-dsr@0.3.5
  - @transcend-io/mcp-server-inventory@0.3.2
  - @transcend-io/mcp-server-preferences@0.3.2
  - @transcend-io/mcp-server-workflows@0.3.2

## 0.4.3

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.4
- @transcend-io/mcp-server-assessment@0.3.4
- @transcend-io/mcp-server-consent@0.2.5
- @transcend-io/mcp-server-dsr@0.3.4

## 0.4.2

### Patch Changes

- @transcend-io/mcp-server-consent@0.2.4

## 0.4.1

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.3
- @transcend-io/mcp-server-assessment@0.3.3
- @transcend-io/mcp-server-consent@0.2.3
- @transcend-io/mcp-server-dsr@0.3.3

## 0.4.0

### Minor Changes

- d2822d5: Stop Datadog (and other container log collectors that key off the stream) from tagging every MCP info log as Error. `SimpleLogger` previously wrote all log levels to stderr unconditionally; in HTTP transport that meant routine lines like `Executing tool: ...`, `Returning N tools`, and `HTTP server listening` were classified as `Error` in Datadog despite the JSON `level` field saying `info`.

  `SimpleLogger` now exposes a static `setInfoToStdout(enabled)` configuration. When enabled (called automatically for HTTP transport in `createMCPServer` and the unified `mcp` CLI), `info` and `debug` route to `process.stdout` while `warn` and `error` stay on `process.stderr`. The default remains all-stderr so stdio MCP transport keeps working without polluting the JSON-RPC protocol on stdout.

  Also:
  - The duplicate-tool-name warning in `ToolRegistry` now goes through `SimpleLogger.warn` instead of bypassing it with a direct `process.stderr.write`, so it benefits from the same routing config and emits structured JSON consistent with the rest of the server's logs.
  - `SimpleLogger` keeps strict `(message: string, data?: unknown)` method signatures for compile-time safety on direct callers, while satisfying a wider variadic `Logger` interface (structurally identical to the one in `@transcend-io/utils`) via TypeScript's method bivariance. No new runtime dependencies introduced.

### Patch Changes

- 270f4f2: While this is not intended as a functional change, we’ve migrated GitHub repositories and build tooling
- Updated dependencies [270f4f2]
- Updated dependencies [d2822d5]
  - @transcend-io/mcp-server-consent@0.2.2
  - @transcend-io/mcp-server-base@0.4.0
  - @transcend-io/mcp-server-admin@0.3.2
  - @transcend-io/mcp-server-assessment@0.3.2
  - @transcend-io/mcp-server-discovery@0.3.1
  - @transcend-io/mcp-server-dsr@0.3.2
  - @transcend-io/mcp-server-inventory@0.3.1
  - @transcend-io/mcp-server-preferences@0.3.1
  - @transcend-io/mcp-server-workflows@0.3.1

## 0.3.1

### Patch Changes

- @transcend-io/mcp-server-admin@0.3.1
- @transcend-io/mcp-server-assessment@0.3.1
- @transcend-io/mcp-server-consent@0.2.1
- @transcend-io/mcp-server-dsr@0.3.1

## 0.3.0

### Minor Changes

- af70fbf: Align MCP env var naming with the rest of the repo.
  - `TRANSCEND_API_URL` now points at the GraphQL backend (default `https://api.transcend.io`), matching `@transcend-io/cli` and the convention used throughout `transcend-io/main`.
  - The Sombra REST endpoint moves to `SOMBRA_URL` (default `https://multi-tenant.sombra.transcend.io`), matching the env var already read by `@transcend-io/cli` and `@transcend-io/sdk` (`createSombraGotInstance`). Setting `SOMBRA_URL` once now applies to both the CLI/SDK and the MCP server.
  - `TRANSCEND_GRAPHQL_URL` is removed.

  **Breaking:**
  - Anyone who previously set `TRANSCEND_API_URL` to a Sombra URL must rename it to `SOMBRA_URL`.
  - Anyone who previously set `TRANSCEND_GRAPHQL_URL` must rename it to `TRANSCEND_API_URL`.

### Patch Changes

- Updated dependencies [af70fbf]
  - @transcend-io/mcp-server-base@0.3.0
  - @transcend-io/mcp-server-admin@0.3.0
  - @transcend-io/mcp-server-assessment@0.3.0
  - @transcend-io/mcp-server-consent@0.2.0
  - @transcend-io/mcp-server-discovery@0.3.0
  - @transcend-io/mcp-server-dsr@0.3.0
  - @transcend-io/mcp-server-inventory@0.3.0
  - @transcend-io/mcp-server-preferences@0.3.0
  - @transcend-io/mcp-server-workflows@0.3.0

## 0.2.1

### Patch Changes

- Updated dependencies [c07cb4f]
  - @transcend-io/mcp-server-workflows@0.2.1
  - @transcend-io/mcp-server-consent@0.1.3

## 0.2.0

### Minor Changes

- d6c7dbf: Add Streamable HTTP transport and dual-auth support (API key + session cookie) to all MCP server packages.

  **Breaking (core):** `TranscendGraphQLBase` and `TranscendRestClient` constructors now accept `AuthCredentials | null` instead of a plain API key string. `createMCPServer`'s `createClients` callback receives `AuthCredentials | null` as its first argument.

  **New:**
  - `--transport http` flag starts an Express-based Streamable HTTP server with per-session isolation
  - `AuthCredentials` discriminated union (`apiKey` | `sessionCookie`) for outbound request authentication
  - `AsyncLocalStorage`-based per-request auth context (`requestAuthContext` / `getRequestAuth`) for safe concurrent multi-tenant operation
  - `resolveAuth` / `tryResolveAuth` for resolving credentials from inbound HTTP headers or env var
  - `buildMcpServer` lower-level factory for creating `Server` instances without transport
  - `runMcpHttp` for starting HTTP servers with session management, SSE resume, health check, and CORS
  - Auth-free initialization for sidecar deployments (Prometheus/Mastra pattern)

### Patch Changes

- 9d2a663: Update for mcp packages to consume new package names for previously name mcp-server, mcp-server-assessments, and mcp-server-core
- Updated dependencies [d6c7dbf]
- Updated dependencies [9d2a663]
  - @transcend-io/mcp-server-base@0.2.0
  - @transcend-io/mcp-server-admin@0.2.0
  - @transcend-io/mcp-server-assessment@0.2.0
  - @transcend-io/mcp-server-discovery@0.2.0
  - @transcend-io/mcp-server-dsr@0.2.0
  - @transcend-io/mcp-server-inventory@0.2.0
  - @transcend-io/mcp-server-preferences@0.2.0
  - @transcend-io/mcp-server-workflows@0.2.0
  - @transcend-io/mcp-server-consent@0.1.2

## 0.0.3

### Patch Changes

- @transcend-io/mcp-server-admin@0.0.3
- @transcend-io/mcp-server-assessments@0.0.3
- @transcend-io/mcp-server-consent@1.0.2
- @transcend-io/mcp-server-dsr@0.0.3

## 0.0.2

### Patch Changes

- @transcend-io/mcp-server-admin@0.0.2
- @transcend-io/mcp-server-assessments@0.0.2
- @transcend-io/mcp-server-consent@1.0.1
- @transcend-io/mcp-server-dsr@0.0.2

## 0.0.1

### Patch Changes

- 8185679: feat(sdk): split consent GQL queries into domain files with shared types

  **SDK (`@transcend-io/sdk`):**
  - Split monolithic `consent/gqls/consentManager.ts` (800+ lines) into domain-focused modules: `cookies.ts`, `dataFlows.ts`, `experiences.ts`, `purposes.ts`, `partitions.ts`, `stats.ts`, `consentManager.ts`
  - Add shared field selection constants (`SERVICE_FIELDS`, `TRACKING_PURPOSE_FIELDS`, `OWNER_FIELDS`, `TEAM_FIELDS`, `ATTRIBUTE_VALUE_FIELDS`) to deduplicate GQL field lists across queries
  - Add `Transcend*Gql` response types next to every GQL constant (e.g. `TranscendCliCookiesResponse`, `TranscendCliDataFlowsResponse`)
  - Add missing GQL queries: `PURPOSES`, `COOKIE_STATS`, `DATA_FLOW_STATS`, `DELETE_COOKIES`, `DELETE_DATA_FLOWS`
  - Extend `DATA_FLOWS` and `COOKIES` queries with parameterized `$filterBy`/`$orderBy` variables and triage fields (`occurrences`, `frequency`, `purposes`, etc.)
  - Extend `UPDATE_DATA_FLOWS` mutation to return full data flow fields
  - Add `totalCount` to `EXPERIENCES` query response
  - Add `id` to owners, teams, and attribute values in all GQL selections
  - Move generic types (`TranscendOwnerGql`, `TranscendTeamGql`, `TranscendAttributeValueGql`) to SDK-wide `gqls/shared.ts`
  - Delete redundant type aliases (`Cookie`, `DataFlow`, `ConsentManagerTheme`, `TranscendPartition`) from fetch/sync files; use GQL types directly
  - Expose optional `orderBy` parameter in `fetchAllDataFlows` and `fetchAllCookies`
  - Add barrel exports: `consent/gqls/index.ts` and `gqls/index.ts`

  **Privacy Types (`@transcend-io/privacy-types`):**
  - Add `OrderDirection` enum (`Asc = 'ASC'`, `Desc = 'DESC'`)

  **MCP Server Core (`@transcend-io/mcp-server-core`):**
  - Make `TranscendGraphQLBase.makeRequest` public (was `protected`)
  - Remove consent-specific types from `types/transcend.ts` (moved to SDK)
  - Remove `@transcend-io/privacy-types` re-exports (consumers import directly)

  **MCP Server Consent (`@transcend-io/mcp-server-consent`):**
  - **BREAKING:** Delete `graphql.ts` (`ConsentMixin`) — tools now call `makeRequest` directly with GQL from SDK
  - **BREAKING:** Remove `airgap_bundle_id` from all tool inputs — auto-resolved from API key via `resolveAirgapBundleId`
  - **BREAKING:** Merge `consent_list_triage_cookies`/`consent_list_triage_data_flows` into `consent_list_cookies`/`consent_list_data_flows` with required `status` filter
  - **BREAKING:** Rename tool `consent_list_triage_cookies` → `consent_list_cookies`, `consent_list_triage_data_flows` → `consent_list_data_flows`
  - Replace hardcoded regimes with real `EXPERIENCES` API call
  - Add `show_zero_activity` support to `consent_get_triage_stats`
  - Use `ConsentTrackerStatus`/`OrderDirection` enums from `@transcend-io/privacy-types` instead of hardcoded strings
  - Import all GQL response types from SDK — zero inline `makeRequest<{...}>` type parameters

  **Future work:** Reuse SDK fetch functions (`fetchAllDataFlows`, `fetchConsentManagerExperiences`) directly once `TranscendGraphQLBase` is compatible with `graphql-request`'s `GraphQLClient` interface.

- Updated dependencies [8185679]
- Updated dependencies [d3f8140]
- Updated dependencies [29868af]
  - @transcend-io/mcp-server-core@0.1.0
  - @transcend-io/mcp-server-consent@1.0.0
  - @transcend-io/mcp-server-dsr@0.0.1
  - @transcend-io/mcp-server-admin@0.0.1
  - @transcend-io/mcp-server-assessments@0.0.1
  - @transcend-io/mcp-server-discovery@0.0.1
  - @transcend-io/mcp-server-inventory@0.0.1
  - @transcend-io/mcp-server-preferences@0.0.1
  - @transcend-io/mcp-server-workflows@0.0.1
