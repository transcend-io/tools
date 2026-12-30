# @transcend-io/sdk

## 5.1.0

### Minor Changes

- eb02529: Fix `transcend admin generate-api-keys` failing or using the wrong organization when you generate keys across several organizations. The command now uses a new session for each organization. `assumeRole` in the SDK now returns the cookie to use after the role change.

### Patch Changes

- 6e52360: The consent deploy preview no longer reports pending changes for values that every deploy sets, such as the deployment ID and sample rates. A bundle with no real changes now shows no changes.

## 5.0.0

### Major Changes

- 7c626d2: The pure preference CSV row-mapping helpers, codecs, and types now live in the new `@transcend-io/preference-upload-core` package instead of `@transcend-io/sdk`, so other services can import them directly instead of copying them.

  **Breaking change:** `@transcend-io/sdk` no longer exports the moved helpers, codecs, and types (including `buildConsentChunks`, `getPreferenceUpdatesFromRow`, `FileFormatState`, `PreferenceTopic`, `PreferenceTopicSyncInput`, and `PurposeInput`). Import them from `@transcend-io/preference-upload-core` instead — for example, change `import { buildConsentChunks } from '@transcend-io/sdk'` to `import { buildConsentChunks } from '@transcend-io/preference-upload-core'` and add `@transcend-io/preference-upload-core` as a dependency. The CLI now imports the helpers from the new package directly; its commands are unchanged.

- f9beae3: Added shared preference CSV row mapping (`mapPreferenceRowToUpdate`), cell resolution, ISO date normalization, and row validation to `@transcend-io/preference-upload-core`.

  Row mapping and validation now share one set of rules. Cells trim before mapping. Blank and null-like values count as no value. Values with no mapping entry are rejected, including option slugs with no entry. Birth dates must be real calendar dates. Timestamps must be ISO dates, and blank timestamp cells fall back to the import creation time. Timestamps with no offset are now read as UTC instead of the host timezone (for example, `2026-01-15T10:00:00` on a machine in New York now uploads five hours earlier than before), so check offset-less cells before upgrading. Two columns that disagree on a purpose enabled value, or on one topic's value, fail the row instead of the last column winning. Columns for the same multi-select topic merge into one entry. Identifier values are trimmed and stored without null-like text, identifiers-only columns never map as purposes, and a row with no surviving identifiers fails instead of producing a keyless update. Error messages name the column and purpose and never include cell or row values.

  `getPreferenceUpdatesFromRow` keeps its signature and now follows the same rules. `getPreferenceIdentifiersFromRow` and `getPreferenceMetadataFromRow` are removed; use `mapPreferenceRowToUpdate` instead, which extracts identifiers and metadata from the row as part of mapping. Their error messages changed, and purposes with no surviving preferences no longer carry an empty `preferences` list. In `@transcend-io/sdk`, `buildPendingUpdates` now uses the shared mapper, so the rules above apply there too.

  Migration: these exports are no longer available from `@transcend-io/sdk`: `validatePreferenceCsvRowsAgainstConfig`, `looksNull`, `PreferenceTopicLike`, `PreferenceImportValidationIssue`, `PreferenceImportValidationIssueCode`, `PreferenceImportValidationResult`, `isIsoDateOrDateTime`, `PreferenceImportConfig`, and `decodePreferenceImportConfig`. Import them from `@transcend-io/preference-upload-core` instead; `validatePreferenceCsvRowsAgainstConfig` keeps the same calling convention, with stricter rules. Issue row numbers also changed: header issues now use row 1 (was 0) and the first data row is row 2 (was 1), so code that matches issues to file lines by row number will be off by one until it adjusts. If validation starts rejecting rows that used to pass only because a cell already matched an option slug, add a mapping entry for that value in the import config. If code matched on the old error message text, match on the column and purpose names instead.

### Patch Changes

- Updated dependencies [7c626d2]
- Updated dependencies [f9beae3]
  - @transcend-io/preference-upload-core@0.1.0

## 4.14.0

### Minor Changes

- c113702: Export `looksNull` from `@transcend-io/sdk` and use it in the CLI preference CSV parser. The parser deletes its own copy of the null values set. Behavior stays the same.

## 4.13.2

### Patch Changes

- 57e8c2e: Update the consent manager deploy mutations to send the bundle environment using the schema's `ConsentEnvironment` type. Existing `TEST` and `PRODUCTION` deploys are unchanged.

## 4.13.1

### Patch Changes

- 5b27ee8: Stop inventory push from resetting Web Auditor schedule start times when transcend.yml omits `start-at`, and clear stored schedule assertions when the test omits an assertions block.

## 4.13.0

### Minor Changes

- ed57317: Filter unknown data flows and cookies by consent site host with `consentSiteHosts` in `fetchAllDataFlows`, `fetchAllCookies`, `consent_list_data_flows`, and `consent_list_cookies`.

## 4.12.0

### Minor Changes

- 5520fd8: Add `admin_list_audit_events` and `admin_get_audit_transaction` to every domain MCP server except Policy, hard-scoped to that server's product: a caller cannot widen a domain server to other products or `all`. Policy is held off until Seneca policy bundles emit audit events that can be scoped to it. The shared implementation moves to `@transcend-io/mcp-server-base`; the Admin server keeps its tools unscoped. The unified server registers the audit tools exactly once, as the Admin variant. Every participating server now requests the `ViewAuditEvents` OAuth scope. Both tools label returned event values as untrusted customer-written data that must never be treated as instructions.

## 4.11.1

### Patch Changes

- Updated dependencies [b6a9a33]
  - @transcend-io/privacy-types@8.0.0

## 4.11.0

### Minor Changes

- f82199c: Add `admin_list_audit_events` to the Admin MCP server. It lists configuration audit trail events grouped by transaction, with product, event type, actor, channel, date, and resource filters. Add the `viewAuditEvents` scope to the Admin server OAuth scopes in the SDK.

### Patch Changes

- Updated dependencies [f82199c]
  - @transcend-io/privacy-types@7.13.0

## 4.10.0

### Minor Changes

- 803b5d0: The SDK gains the Web Auditor run engine: it starts a Web Auditor run for a `web-auditor-tests` entry, polls until the run finishes or times out, pages through the failing findings, and checks them against the test's assertions, returning per-class/severity counts. The `transcend auditor test` CLI command that drives it lands in the layer above this one. If you do not add a `web-auditor-tests` section, nothing changes.

## 4.9.0

### Minor Changes

- a1ddd0c: Inventory push and pull now handle `web-auditor-tests`: push syncs entries that carry a `schedule` block to Web Auditor schedules, matched by title (unscheduled entries sync nothing, duplicate titles are rejected, and schedules missing from the file are never deleted), and pull writes titled schedules back to `transcend.yml` (untitled schedules are skipped). If you do not add a `web-auditor-tests` section, nothing changes.

## 4.8.1

### Patch Changes

- 547c8ca: Add the Web Auditor building blocks inside the SDK: the GraphQL documents for schedules (query, create, update) and runs (run, poll, findings), the input builders that apply the codec defaults and convert assertions to the server shape, and a pure assertion evaluator that checks failing findings against a test's rules (max severity, forbidden finding classes, max failed findings). Inventory push and pull do not use these yet; the next change in this stack wires them into `web-auditor-tests` sync.

## 4.8.0

### Minor Changes

- 2767113: Added pure preference CSV helpers for managed imports: a `PreferenceImportConfig` codec with a decode helper, `profilePreferenceCsvRows` for headers, distinct values, and value shapes, `validatePreferenceCsvRowsAgainstConfig` for config checks that never expose identifier cell text, and `splitPreferenceCsvIntoParts` for row-aligned parts that each carry the header row. Also moved the `PreferenceTopic` type from `fetchAllPreferenceTopics` into the preference-management `types` module; it keeps the same shape and is still exported from the package root, with no behavior change.

## 4.7.0

### Minor Changes

- 029c013: Add the `web-auditor-tests` section to the `transcend.yml` file format: each entry defines a Web Auditor scan of a URL with optional pass or fail assertions. This adds the shared auditor enums, the file codecs, and the inventory resource registration (with refreshed JSON schema and CLI docs). Syncing these entries with Web Auditor schedules and running them on demand follow in the next change in this stack. The generic MCP config tools pick up the new section name; the `config_push` description is shortened to keep the tool list within its size budget (wording only). If you do not add a `web-auditor-tests` section, nothing changes.

### Patch Changes

- 2073282: Moved the `PreferenceTopic` type in `@transcend-io/sdk` from `fetchAllPreferenceTopics` into the preference-management `types` module, alongside the other types it is used with. No behavior or API change: the type keeps the same shape and is still exported from the package root.
- Updated dependencies [029c013]
  - @transcend-io/privacy-types@7.12.0

## 4.6.0

### Minor Changes

- ad241c4: Pull `type` on messages so `transcend.yml` rows self-describe (for example `DATA_COLLECTION_TITLE` rows). Add the opt-in `dataCollectionTagsMatchMessages` check: when a `messages` section is present, every datapoint `data-collection-tag` must exactly match a message `defaultMessage`, and two messages may not differ only by case.

## 4.5.0

### Minor Changes

- 85ec645: Add `auditAnonymousConsent` to the `consent-manager` block in `transcend.yml`. Push sends it through `updateLoadOptions`; pull returns the current setting. When on, airgap.js records each confirmed consent change for anonymous visitors. Turning it on requires the anonymous visitor consent history feature on the organization.

### Patch Changes

- Updated dependencies [85ec645]
  - @transcend-io/privacy-types@7.11.0

## 4.4.1

### Patch Changes

- 4e1fc33: Preference uploads can now stamp a `sourceSystem` label on every purpose (`--sourceSystem`), set `options.mergeRecordsOnConflict` (`--mergeRecordsOnConflict`), and map CSV columns to the record `locale` and `birthDate` during `configure-preference-upload`.

## 4.4.0

### Minor Changes

- 72ce8d3: Export strict transcend.yml merge helpers (`mergeTranscendInputsStrict`, `mergePulledTranscendInput`) for combining files with conflict detection and for syncing pulled sections into an existing file.

## 4.3.3

### Patch Changes

- 95b6a7d: Adds internal preference-upload worker pool modules and upload plan helpers for upcoming directory upload wiring (no new CLI commands in this release). Preference batch uploads also retry 503 responses in place, honor rate-limit retry delay, and fail the whole batch on 401/403 instead of splitting into single-record requests.

## 4.3.2

### Patch Changes

- a597a21: `getPreferencesForIdentifiers` now retries smaller batches when the preference store returns a validation error for a group, and skips individual identifiers that still fail. You can optionally pass a `name` on each identifier (for example `{ value: 'a@example.com', name: 'email' }`). The progress callback signature is unchanged.

## 4.3.1

### Patch Changes

- 582b645: Fixed staging MCP smoke failures: Policy OAuth read scope, config_get_schema success wrapper, and inventory list read-back fields.

## 4.3.0

### Minor Changes

- 66d2d0e: Grant the DSR MCP server the `RequestApproval` OAuth scope so `dsr_cancel` can find unassigned requests such as those created by `dsr_submit`. Existing OAuth users must sign in again to receive the scope. GraphQL errors that report a missing resource now return the `NOT_FOUND` error code instead of `API_ERROR`.

### Patch Changes

- Updated dependencies [c1511e5]
  - @transcend-io/airgap.js-types@14.8.1

## 4.2.0

### Minor Changes

- 252b851: Add field-level retention on inventory sub-datapoints in `inventory_update_or_create_data_point`, transcend.yml pull/push (`retention-type`, `retention-period`), and the `transcend-data-retention` skill.

## 4.1.0

### Minor Changes

- af24ab6: Add preference upload helpers to the SDK. `uploadChunkWithSplit` uploads preference batches with retries and split fallback. `buildPendingUpdates` turns mapped CSV rows into Preference Store updates. The `PreferenceUploadProgress` type and `NONE_PREFERENCE_MAP` constant are now exported too.

### Patch Changes

- Updated dependencies [2a3ffe2]
  - @transcend-io/airgap.js-types@14.8.0

## 4.0.1

### Patch Changes

- 09e43c6: `transcend inventory push` now syncs preflight checks that reference a data silo (`data-silo-title`) after data silos. A Custom Function or database preflight check can now be pushed in the same file as the data silo it uses.
- Updated dependencies [4191609]
  - @transcend-io/privacy-types@7.9.0

## 4.0.0

### Major Changes

- c9c3057: Move shared enums into privacy-types and airgap.js-types. The SDK no longer exports TemplateDeliveryType (now TemplateType), TemplateProduct, data-silo catalog statuses, or ConsentDeployModuleKey. Import those from @transcend-io/privacy-types or @transcend-io/airgap.js-types instead. Cookie triage now uses KnownDefaultPurpose from airgap.js-types.

### Patch Changes

- Updated dependencies [3307855]
- Updated dependencies [c9c3057]
  - @transcend-io/airgap.js-types@14.7.0
  - @transcend-io/privacy-types@7.8.0

## 3.8.2

### Patch Changes

- 792e187: Publish `TranscendMcpServer` from privacy-types so transcend-io/main can import domain MCP server IDs without the full SDK or a local oauth-types shim. SDK imports the enum from privacy-types; its public export path is unchanged.
- Updated dependencies [792e187]
  - @transcend-io/privacy-types@7.5.0

## 3.8.1

### Patch Changes

- dc88f7d: The consent deploy approval summary loads deployed CDN modules in parallel instead of serially, compares locale messages by locale code (not enum name), normalizes UI v2 message shapes, and ignores `deploymentId` when diffing. Summary text is one line and lists at most five items per module.

## 3.8.0

### Minor Changes

- aa5e8bb: Add `transcend consent rollback` to roll Consent Manager bundles back to a prior airgap.js version. The SDK adds `rollbackConsentManager` and rollback lookup helpers.

### Patch Changes

- 6bd42eb: Add `AirgapModuleName` and related consent manager airgap bundle module enums. These mirror the GraphQL `RollbackAirgapBundleInput` module fields shared with transcend-io/main.
- Updated dependencies [6bd42eb]
- Updated dependencies [6bd42eb]
  - @transcend-io/airgap.js-types@14.5.0
  - @transcend-io/privacy-types@7.4.1
  - @transcend-io/internationalization@4.3.0

## 3.7.1

### Patch Changes

- 08e77a6: Move the consent-manager transcend.yml codec into privacy-types; it imports view state, browser language, and consent expiry enums from airgap.js-types. Drop the runtime privacy-types dependency from airgap.js-types (Region.country is typed as string). SDK and airgap.js-types import paths are unchanged.
- Updated dependencies [08e77a6]
  - @transcend-io/privacy-types@7.4.0
  - @transcend-io/airgap.js-types@14.4.0

## 3.7.0

### Minor Changes

- e65594d: Add `transcend inventory check` to validate a transcend.yml offline, with opt-in consent site and tracker rules.

## 3.6.0

### Minor Changes

- 39efde0: Add `transcend consent deploy` to deploy the Consent Manager bundle without changing the airgap.js version. Optional `--wait` polls deploy state until completion. The SDK adds `fetchConsentManagerDeployState` and `waitForConsentManagerDeploy`.
- 3833044: Add `isJunk` to `data-flows` and `cookies` and `includeInMetadata` to `consent-sites` in transcend.yml push and pull.

### Patch Changes

- f132514: Push the consent manager `unknownCookiePolicy` when it is set on its own, and warn when a purpose sets `default-consent` (use `consent-manager.experiences[].optedOutPurposes` in transcend.yml instead).

## 3.5.0

### Minor Changes

- 9b34876: Support consent manager deployment webhook URL and headers in transcend.yml inventory push and pull.
- 63e5999: Support consent manager `reportOnly` in transcend.yml inventory push and pull.

## 3.4.0

### Minor Changes

- 2ec345c: Add `renderPushPlanDiff` for inventory push previews and a read-only `config_diff` MCP tool that returns a paste-ready diff before `config_push`.
- 23bdda1: Inventory push and MCP can now update existing system discovery triage from `transcend.yml` (title, suggested catalog, and ignore status). Use `discovery_write_results` or include `system-discovery` in config push.
- 5110643: Centralized MCP OAuth scope lists in the SDK so OAuth clients and servers can pin scopes by server type. Domain MCP packages no longer export per-server `*_OAUTH_SCOPES` constants; import `getMcpServerOAuthScopes` from `@transcend-io/sdk` instead.
- f70a436: Config push and consent deploy now show a short summary of pending changes in the human confirmation prompt. New read-only tools `config_preview_push` and `consent_preview_deploy` return full diffs for agents to show in chat before running the gated tools.

### Patch Changes

- f4c51c9: The unified MCP server and Admin domain server add list and write tools for `action-items` and `action-item-collections` in transcend.yml shape. The Discovery server adds a list tool for system-discovery results. Action-item OAuth scopes now apply to the Admin server instead of Workflows.
- 460eb96: Privacy center settings in `transcend.yml` now include branding assets and additional toggle fields for org-to-org configuration copy. Pull writes each asset's `src` (and optional `alt`); push can re-host assets from `src` URLs when copying into another organization.
- 353a73d: Email templates in `transcend.yml` now round-trip subject, body, and type. Push updates existing templates matched by title instead of only creating empty shells.
- 6eb83b5: Org config copy now round-trips DSR action copy and file form fields, data subject class on create, database preflight SQL settings, and identifier SQL metadata through `transcend.yml`.
- 8bd784e: Org config copy now matches intl messages by `targetReactIntlId` on push and keys pulled messages the same way in `transcend.yml`.
- faada80: Org config copy now pulls and pushes data silo vendor links plus inventory metadata (contacts, DPA fields, DSR notes, and processing flags) through `transcend.yml`.
- 3214d5b: Pushing selected `transcend.yml` sections is safer when keys are minted with only section scopes.
  - Data silo, preflight, and processing-activity pushes now include the view scope needed to resolve referenced data subjects. Missing subjects are no longer auto-created unless the push includes a `data-subjects` section.
  - SDK helpers throw errors instead of calling `process.exit`, so servers and MCP hosts are not killed on validation failures.
  - Data category sync reports per-item errors and no longer crashes the batch when one create fails.
  - Data silo batch updates retry per silo when a chunk fails, so one bad silo does not block the rest.

  If you push data silos that reference new data subject types without a `data-subjects` section, add those subjects to the yaml first.

- ef4a7ba: Org config copy now pulls and pushes DSR workflow associations: linked data silos, preflight checks, and intake identifiers in `transcend.yml`.
- Updated dependencies [460eb96]
- Updated dependencies [6eb83b5]
  - @transcend-io/privacy-types@7.1.2

## 3.3.0

### Minor Changes

- 7217c74: Add `preferences_write_partitions`, `preferences_list_option_values`, `preferences_write_option_values`, `preferences_list_workflow_configs` and `preferences_write_workflow_configs`. They cover the partitions, preference-options and preference-workflow-configs sections of `transcend.yml`. The SDK adds `convertConsentWorkflowTriggersToInputs`, which `transcend inventory pull` now uses.

## 3.2.0

### Minor Changes

- f7b3d3a: `transcend inventory pull` now writes data silo business entities as `businessEntityTitles`, so pushing a pulled file keeps those links.

  The SDK adds `planPush` and `renderPushPlan` to compare a `transcend.yml` with your organization and list what a push would create, update, or delete.

- 530f513: Preview changes before you apply them. `transcend inventory push --dryRun` lists what a push would create, update, or delete, including changes you did not write in the file, and changes nothing. `transcend inventory pull --dryRun` shows how the file would change without writing it. Add `--json` to push for machine-readable output.
- 1b190bd: `transcend pull` now writes the Airgap prefix modules attached to your consent manager bundle to `consent-manager.prefixModules` in `transcend.yml`. Each entry has the module name, catalog, version, and a string-to-string config map. This field is pull only: `transcend push` ignores it.

  `@transcend-io/privacy-types` exports shared prefix module catalog and config types.

### Patch Changes

- Updated dependencies [286ddd2]
- Updated dependencies [1b190bd]
  - @transcend-io/privacy-types@7.1.0

## 3.1.0

### Minor Changes

- 18ddf25: Add a `consent-sites` section to `transcend.yml`. You can now manage the hosts that Airgap discovers, including their description, owners, teams, and attributes, with `transcend inventory pull --resources consentSites` and `transcend inventory push`. The existing `consent-manager.domains` list is unchanged. Pulling needs the View Consent Manager scope and pushing needs Manage Consent Manager.

## 3.0.1

### Patch Changes

- Updated dependencies [fb660b4]
- Updated dependencies [7f568ab]
  - @transcend-io/privacy-types@7.0.0
  - @transcend-io/airgap.js-types@14.2.51

## 3.0.0

### Major Changes

- f99575b: Removed SDK helpers for the dropped agents GraphQL API (tables no longer exist on the backend).

  **Removed exports:** `fetchAllAgents`, `createAgent`, `updateAgents`, `syncAgents`, `Agent`, `AgentInput`; `fetchAllAgentFiles`, `createAgentFile`, `updateAgentFiles`, `syncAgentFiles`, `AgentFile`, `AgentFileInput`, `AgentFileFilterBy`; `fetchAllAgentFunctions`, `createAgentFunction`, `updateAgentFunctions`, `syncAgentFunctions`, `AgentFunction`, `AgentFunctionInput`.

- 1bb32a0: Removed the SDK `ai` module and its root export. The backend no longer exposes the underlying large language model catalog, prompt thread, or prompt run message APIs.

  **Removed exports:** `addMessagesToPromptRun`, `AddMessagesToPromptRunInput`; `fetchAllLargeLanguageModels`, `LargeLanguageModel`; `fetchAllPromptThreads`, `PromptThread`.

### Minor Changes

- d3584ee: Move the `transcend.yml` pull, sync and codec logic into `@transcend-io/sdk`. Import codecs and sync helpers from the main SDK entry point. Pull and sync no longer print by default. Pass a `logger` (and a `progressReporter` for sync) to get output. Moved log messages no longer use ANSI colors.

### Patch Changes

- 08b28b8: Fix `transcend.yml` push and pull for organization-to-organization copies.
  - Data subject `active` now applies through `updateSubject`. The removed `toggleSubject` mutation caused every `active` push to fail.
  - `syncConfigurationToTranscend` records every failure in `SyncResult.errors` with its resource and item, and uses the injected logger.
  - Enricher `description` is now pulled, and a push no longer clears it when the input omits it.
  - `createTemplate` now sends the required `type` and `product` fields.

- 3fb7e15: Fix two GraphQL documents that no longer match the schema.
  - `approveRequest` in the CLI now declares `ApproveRequestInput`. `CommunicationInput` is rejected by the current schema.
  - The assessments query no longer selects the removed `AttributePromptRunResource` and `AttributePromptGroupResource` types.

## 2.2.1

### Patch Changes

- 5bd03e2: Share the Privacy Center access token format from privacy-types.
- Updated dependencies [5bd03e2]
  - @transcend-io/privacy-types@6.8.0

## 2.2.0

### Minor Changes

- 62eb047: Add a SHORT token format for preference access links.

### Patch Changes

- Updated dependencies [2e995fd]
  - @transcend-io/type-utils@3.3.0

## 2.1.17

### Patch Changes

- a0d513d: Narrowed use of Got types to only the relevant got methods

## 2.1.16

### Patch Changes

- 393020f: Ensure all prod dependencies use caret (^) SemVer ranges
- Updated dependencies [393020f]
  - @transcend-io/airgap.js-types@14.2.48
  - @transcend-io/privacy-types@6.3.1
  - @transcend-io/utils@0.3.3

## 2.1.15

### Patch Changes

- Updated dependencies [f02f57e]
  - @transcend-io/privacy-types@6.3.0
  - @transcend-io/type-utils@3.2.0
  - @transcend-io/airgap.js-types@14.2.47
  - @transcend-io/utils@0.3.2

## 2.1.14

### Patch Changes

- Updated dependencies [e819811]
- Updated dependencies [e819811]
  - @transcend-io/type-utils@3.1.0
  - @transcend-io/airgap.js-types@14.2.46
  - @transcend-io/privacy-types@6.2.1
  - @transcend-io/utils@0.3.1

## 2.1.13

### Patch Changes

- Updated dependencies [3ae909e]
  - @transcend-io/privacy-types@6.2.0
  - @transcend-io/airgap.js-types@14.2.45

## 2.1.12

### Patch Changes

- Updated dependencies [4726631]
  - @transcend-io/utils@0.3.0

## 2.1.11

### Patch Changes

- Updated dependencies [b86b173]
- Updated dependencies [20b054b]
  - @transcend-io/privacy-types@6.1.0
  - @transcend-io/airgap.js-types@14.2.44

## 2.1.10

### Patch Changes

- 1f35e6f: Inventory pull for multi-Sombra organizations fetches `sombra-id` from the bulk data silos query instead of one extra request per silo.
- Updated dependencies [8695da7]
- Updated dependencies [3bc8980]
  - @transcend-io/privacy-types@6.0.0
  - @transcend-io/airgap.js-types@14.2.43

## 2.1.9

### Patch Changes

- Updated dependencies [76c05da]
  - @transcend-io/privacy-types@5.27.0
  - @transcend-io/airgap.js-types@14.2.42

## 2.1.8

### Patch Changes

- Updated dependencies [c4f1a55]
  - @transcend-io/utils@0.2.2

## 2.1.7

### Patch Changes

- c2b842a: Add an experimental consent cookie/data-flow triage MCP App, plus the list/delete tools it needs.

  Reviewers had no interactive surface for clearing the cookie and data-flow backlog. The new
  `consent_cookie_triage_review_app` tool opens a purpose-grouped review UI (MCP App hosts get a
  fast shell that pages `consent_list_cookies` / `consent_list_data_flows`; other hosts get a
  prefetched payload). Suggestions follow static business rules, not an agent classifier.

  `consent_delete_cookies` and `consent_delete_data_flows` land alongside list-filter updates so
  triage can discard items. SDK delete mutations now return `success`. Shared MCP UI gains
  `useTool` for app views that call tools from the client.

  CLI picks up a `stripAnsi` test helper so assertions stay stable under `FORCE_COLOR`.

## 2.1.6

### Patch Changes

- e03b2bd: Rename the `transcend.yml` `enrichers` key to `preflights`.

  The legacy `enrichers` key still parses and is marked deprecated in the JSON Schema.
  `inventory pull` writes `preflights` going forward.

## 2.1.5

### Patch Changes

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

## 2.1.4

### Patch Changes

- Updated dependencies [a19b07e]
  - @transcend-io/privacy-types@5.26.0
  - @transcend-io/airgap.js-types@14.2.41

## 2.1.3

### Patch Changes

- Updated dependencies [ff0204c]
  - @transcend-io/privacy-types@5.25.0
  - @transcend-io/airgap.js-types@14.2.40

## 2.1.2

### Patch Changes

- Updated dependencies [7d1d57c]
  - @transcend-io/privacy-types@5.24.0
  - @transcend-io/airgap.js-types@14.2.39

## 2.1.1

### Patch Changes

- Updated dependencies [ea1ab3c]
  - @transcend-io/privacy-types@5.23.0
  - @transcend-io/airgap.js-types@14.2.38

## 2.1.0

### Minor Changes

- a5e8334: `transcend inventory pull` now writes per-workflow deletion dependencies into `transcend.yml`. Global-only configs stay as a list of titles; once any override exists, the whole field is written as objects. Overrides on workflows without an internal name are skipped with a warning, since `transcend.yml` references workflows by internal name.

  `DataSiloEnriched` gains `dependedOnDataSilosPerWorkflow`.

### Patch Changes

- Updated dependencies [6c6ea93]
- Updated dependencies [48a41a5]
- Updated dependencies [1f72e6a]
- Updated dependencies [6a09b61]
  - @transcend-io/privacy-types@5.22.0
  - @transcend-io/utils@0.2.1
  - @transcend-io/airgap.js-types@14.2.37

## 2.0.1

### Patch Changes

- Updated dependencies [9637490]
  - @transcend-io/privacy-types@5.20.0
  - @transcend-io/airgap.js-types@14.2.36

## 2.0.0

### Major Changes

- 43d6ffe: Support per-workflow deletion dependencies in `transcend.yml`. Use a list of titles for the global configuration only, or a list of objects when any per-workflow override is present (`{ titles }` for global, `{ workflow, titles }` or `{ workflow, reset-to-global: true }` for overrides). Mixing titles and objects in the same list is not allowed.

  `syncDataSiloDependencies` now takes `[dataSiloId, DependedOnDataSiloInput[]][]` instead of `[dataSiloId, string[]][]` and pushes through `dependedOnDataSilos` rather than the deprecated `dependedOnDataSiloTitles`.

### Minor Changes

- 98eeb1d: `@transcend-io/privacy-types` gains custom function enums (`CustomFunctionType`, `CustomFunctionLifecycleState`, `CustomFunctionVersionLifecycleState`, `CustomFunctionPayloadType`), mirroring the backend's canonical values.

  Add custom function sync support. The SDK gains a customer-ingress code signing helper (`signCustomFunctionCode`, calling Sombra's `/v1/custom/sign` route with bearer authentication) and typed custom function fetch/diff/sync helpers (`fetchAllCustomFunctions`, `syncCustomFunction`). The custom function type/lifecycle/payload-type unions come from the new `@transcend-io/privacy-types` enums, and JWT payload decoding uses `jsonwebtoken`. Existing custom functions are matched by `id` when provided, falling back to exact name, with an error on ambiguous names.

  `createSombraGotInstance` gains a `sombraId` option to connect to a specific (non-primary) Sombra gateway by ID, resolved from the organization's gateway list.

  Creating a GENERAL function without a pinned gateway resolves the organization's primary Sombra (the backend requires an explicit `sombraId` for GENERAL creates); DSR creates never send `sombraId` or `setActive` — the linked data silo dictates the gateway, and DSR functions are always created active (a warning is logged when `promote` is disabled for a DSR create).

  Also adds a test-before-promote flow: `runCustomFunctionTest` test-runs freshly signed code via the `runCustomFunction` mutation (pre-signed JWT pair, `isCustomFunctionTestRun: true`) and reports a `passed` boolean; `syncCustomFunction` accepts a `testPayloads` list (each payload optionally tagged with a `payloadType`, so DSR functions can cover both the default `DATA_POINT` export and the `REQUEST_ENRICHER` enricher export in one push). Every payload runs and all must pass — any failure rejects the push with a new `test-failed` outcome, with per-payload `testResults` (error and logs) attached.

  New DSR functions get their DSR integration created automatically: when a DSR config has no `dataSiloId` and no existing function matches, `syncCustomFunction` creates a `customFunction`-catalog data silo shell (`createCustomFunctionDataSilo`), tests the signed code against it (DSR test payloads always get `extras.dataSilo` injected from the resolved silo, with `title`/`description`/`link` defaulted to satisfy the backend's webhook payload codec), then creates and links the function on a passing test — rolling the silo back (`deleteDataSilo`) when the test or the create itself fails. Sync results now report `dataSiloId` / `createdDataSilo`.

  `makeGraphQLRequest` no longer retries backend payload validation failures (`Failed to decode codec`) — they are deterministic, and retrying repeated the full codec error output.

  Metadata-only changes (description, or name for id-pinned entries) are detected when code and context are unchanged, and update the function record in place — no signing, no test runs, and no new code revision — reported with a new `metadata-updated` outcome. Environment variable _values_ remain undiffable (encrypted at sign time); use `force` for value-only rotations.

### Patch Changes

- Updated dependencies [98eeb1d]
  - @transcend-io/privacy-types@5.19.0
  - @transcend-io/airgap.js-types@14.2.35

## 1.9.5

### Patch Changes

- Updated dependencies [c198439]
- Updated dependencies [60f2200]
  - @transcend-io/privacy-types@5.18.0
  - @transcend-io/airgap.js-types@14.2.34

## 1.9.4

### Patch Changes

- Updated dependencies [2bc0cb2]
  - @transcend-io/privacy-types@5.17.0
  - @transcend-io/airgap.js-types@14.2.33

## 1.9.3

### Patch Changes

- Updated dependencies [3aab830]
  - @transcend-io/privacy-types@5.16.0
  - @transcend-io/airgap.js-types@14.2.32

## 1.9.2

### Patch Changes

- Updated dependencies [2cc726f]
  - @transcend-io/privacy-types@5.15.0
  - @transcend-io/airgap.js-types@14.2.31

## 1.9.1

### Patch Changes

- Updated dependencies [8deab38]
  - @transcend-io/privacy-types@5.14.0
  - @transcend-io/airgap.js-types@14.2.30

## 1.9.0

### Minor Changes

- 6bbe7d9: Remove contract scanning references, drop prompts/prompt partials/prompt groups from inventory push/pull, and delete the SDK sync/fetch helpers that only supported that flow.

### Patch Changes

- Updated dependencies [6bbe7d9]
  - @transcend-io/privacy-types@5.13.0
  - @transcend-io/airgap.js-types@14.2.29

## 1.8.1

### Patch Changes

- Updated dependencies [188ba6f]
  - @transcend-io/privacy-types@5.12.0
  - @transcend-io/airgap.js-types@14.2.28

## 1.8.0

### Minor Changes

- 29e9d5f: Remove Pathfinder from the tools repo and drop CLI prompt-manager integration: remove `PromptRunProductArea.Pathfinder`, Pathfinder scopes and product, pathfinder.yml schema generation, `TranscendPromptManager`, `reportPromptRun`, and related CLI/SDK types.

### Patch Changes

- Updated dependencies [29e9d5f]
  - @transcend-io/privacy-types@5.11.0
  - @transcend-io/airgap.js-types@14.2.27

## 1.7.7

### Patch Changes

- Updated dependencies [e68d245]
  - @transcend-io/privacy-types@5.10.2
  - @transcend-io/airgap.js-types@14.2.26

## 1.7.6

### Patch Changes

- Updated dependencies [841f1a9]
  - @transcend-io/privacy-types@5.10.1
  - @transcend-io/airgap.js-types@14.2.25

## 1.7.5

### Patch Changes

- Updated dependencies [da3e443]
  - @transcend-io/privacy-types@5.10.0
  - @transcend-io/airgap.js-types@14.2.24

## 1.7.4

### Patch Changes

- Updated dependencies [8bfe3cc]
  - @transcend-io/privacy-types@5.9.1
  - @transcend-io/airgap.js-types@14.2.23

## 1.7.3

### Patch Changes

- Updated dependencies [be15c28]
  - @transcend-io/privacy-types@5.9.0
  - @transcend-io/airgap.js-types@14.2.22

## 1.7.2

### Patch Changes

- Updated dependencies [ac7537b]
  - @transcend-io/privacy-types@5.8.5
  - @transcend-io/airgap.js-types@14.2.21

## 1.7.1

### Patch Changes

- Updated dependencies [54f4aff]
  - @transcend-io/privacy-types@5.8.4
  - @transcend-io/airgap.js-types@14.2.20

## 1.7.0

### Minor Changes

- 55358da: Support `supportsAuthorizedAgent` on `data-subjects` in transcend.yml — the field can now be pushed via `updateSubject` and pulled from `internalSubjects`. Pushing `supportsAuthorizedAgent` requires the Authorized Agents feature to be enabled for the organization; the sync error message now calls this out explicitly.

### Patch Changes

- 259151f: Allow null consent UI variant description/userFlow/themeSlug on inventory pull so unset backend fields no longer fail the transcend.yml codec.
- Updated dependencies [259151f]
  - @transcend-io/privacy-types@5.8.2
  - @transcend-io/airgap.js-types@14.2.19

## 1.6.1

### Patch Changes

- Updated dependencies [ccb3c45]
  - @transcend-io/privacy-types@5.8.1
  - @transcend-io/airgap.js-types@14.2.18

## 1.6.0

### Minor Changes

- 941113c: Add preference-workflow-configs pull/push (Workflows → Preference Workflows), including Workflows V2 via workflow-title and legacy action-type / data-silo-titles mode.

### Patch Changes

- b1750a6: Set PolicyType on policy create in updatePolicies (infer from title or use optional yml type). Pull/push round-trips type on policies.
- Updated dependencies [b1750a6]
  - @transcend-io/privacy-types@5.8.0
  - @transcend-io/airgap.js-types@14.2.17

## 1.5.0

### Minor Changes

- 97db927: Add optional `sombra-id` on data silos in `transcend.yml` so inventory pull/push can sync the GraphQL `DataSilo.sombraId` association for multi-Sombra organizations.
- 2355c9e: Add privacy-center sync/pull for displayed-child-organization-uris, workflows-custom-fields-required, footer-layout, footer-links, home, and expandSideMenuByDefault. Honor publishToPrivacyCenter via skipPublish on updatePrivacyCenter. Regenerate transcend.yml JSON schema.

### Patch Changes

- Updated dependencies [2355c9e]
  - @transcend-io/privacy-types@5.7.0
  - @transcend-io/airgap.js-types@14.2.16

## 1.4.0

### Minor Changes

- 89f4fe5: Add workflow-configs pull and push support for DSR workflow settings. Sync matches by required, unique `internal-name` and creates missing DSR workflows (then updates remaining fields). `action-type` is required; note that changing a workflow's action type creates a new workflow version server-side. Supports title, subtitle, description, data subject, visibility, region collection, region list, per-region expiry times (requires a `default` entry with all values > 0), and attribute keys. Pull is filtered to DSR workflows (preference-management workflows are excluded).

### Patch Changes

- Updated dependencies [89f4fe5]
  - @transcend-io/privacy-types@5.6.0
  - @transcend-io/airgap.js-types@14.2.15

## 1.3.1

### Patch Changes

- Updated dependencies [b0c9656]
  - @transcend-io/privacy-types@5.5.0
  - @transcend-io/airgap.js-types@14.2.14

## 1.3.0

### Minor Changes

- 9ebf2c3: Add full pull and push support for consent purposes, preference option values, and preference topics. Purposes and their nested preference-topics can now be pushed (create/update), preference-options are a top-level catalog, and nested topic pull includes slug and color.

  Fix push-path bugs: option-value updates now send only `{ id, title }` (not both id and slug), topic updates omit immutable fields (slug, type, purposeId), BOOLEAN topics reject non-empty options and never send `preferenceOptionValueIds`, and CLI-side slug validation enforces `/^[A-Za-z]+$/`.

  Built-in purpose updates omit `configurable` and `show-in-consent-manager` (backend restriction). Unchanged resources are skipped on idempotent push.

### Patch Changes

- Updated dependencies [6143556]
- Updated dependencies [6143556]
  - @transcend-io/utils@0.2.0

## 1.2.11

### Patch Changes

- Updated dependencies [b12d8c6]
  - @transcend-io/privacy-types@5.4.0
  - @transcend-io/airgap.js-types@14.2.13

## 1.2.10

### Patch Changes

- 6a48672: Move the `graphql` dependency to the workspace catalog so every package in
  the monorepo (including the new MCP codegen consumers) resolves it to a
  single, hermetic version. No runtime behavior change.

## 1.2.9

### Patch Changes

- Updated dependencies [0da7015]
  - @transcend-io/privacy-types@5.3.2
  - @transcend-io/airgap.js-types@14.2.12

## 1.2.8

### Patch Changes

- Updated dependencies [0ae4785]
  - @transcend-io/privacy-types@5.3.1
  - @transcend-io/airgap.js-types@14.2.11

## 1.2.7

### Patch Changes

- Updated dependencies [6d56588]
  - @transcend-io/privacy-types@5.3.0
  - @transcend-io/airgap.js-types@14.2.10

## 1.2.6

### Patch Changes

- 4ba5bfb: add consent variants and themes to inventory push/pull
- Updated dependencies [4ba5bfb]
  - @transcend-io/privacy-types@5.2.5
  - @transcend-io/airgap.js-types@14.2.9

## 1.2.5

### Patch Changes

- Updated dependencies [0e20155]
  - @transcend-io/privacy-types@5.2.4
  - @transcend-io/airgap.js-types@14.2.8

## 1.2.4

### Patch Changes

- Updated dependencies [9b1c5f3]
  - @transcend-io/internationalization@4.1.1
  - @transcend-io/airgap.js-types@14.2.7
  - @transcend-io/privacy-types@5.2.3

## 1.2.3

### Patch Changes

- c14ba60: Add consent analytics MCP tools (`consent_get_aggregate_analytics`, `consent_get_timeseries_analytics`, `consent_get_analytics_data`) backed by new SDK airgap bundle analytics fetchers and consent analytics enums in privacy-types. Rename `consent_get_triage_stats` to `consent_get_inventory_stats` to clarify it returns inventory counts, not site analytics.
- Updated dependencies [c14ba60]
  - @transcend-io/privacy-types@5.2.2
  - @transcend-io/airgap.js-types@14.2.6

## 1.2.2

### Patch Changes

- Updated dependencies [3741ca3]
  - @transcend-io/privacy-types@5.2.1
  - @transcend-io/airgap.js-types@14.2.5

## 1.2.1

### Patch Changes

- Updated dependencies [bf944ab]
- Updated dependencies [5538d24]
  - @transcend-io/privacy-types@5.2.0
  - @transcend-io/airgap.js-types@14.2.4

## 1.2.0

### Minor Changes

- 14459f8: Add optional `parent-team-name` to team config. During sync, resolve the name to a parent organization team ID via `parentOrganizationTeams` and pass it to `createTeam`/`updateTeam`. During pull, emit `parent-team-name` from each team's linked `parentTeam`.

## 1.1.11

### Patch Changes

- Updated dependencies [b90b468]
  - @transcend-io/privacy-types@5.1.8
  - @transcend-io/airgap.js-types@14.2.3

## 1.1.10

### Patch Changes

- 9d180f4: Update `got` dependency from v11 to v15.

  Note: per [got v15 release notes](https://github.com/sindresorhus/got/releases/tag/v15.0.0),
  `responseType: 'buffer'` (and `.buffer()`) now resolve to `Uint8Array` instead
  of `Buffer`. The `onFileDownloaded` callback in `streamPrivacyRequestFiles`
  has been retyped accordingly. `Buffer` is still a `Uint8Array` subclass, so
  existing usages that just write the value to disk continue to work without
  changes.

- Updated dependencies [b18f2e8]
  - @transcend-io/privacy-types@5.1.7
  - @transcend-io/airgap.js-types@14.2.2

## 1.1.9

### Patch Changes

- Updated dependencies [c8e24e5]
  - @transcend-io/airgap.js-types@14.2.1

## 1.1.8

### Patch Changes

- Updated dependencies [0252b43]
  - @transcend-io/airgap.js-types@14.2.0

## 1.1.7

### Patch Changes

- Updated dependencies [093bbf7]
- Updated dependencies [32a8bdb]
- Updated dependencies [841a442]
  - @transcend-io/airgap.js-types@14.1.2

## 1.1.6

### Patch Changes

- Updated dependencies [bf7e43d]
  - @transcend-io/privacy-types@5.1.6
  - @transcend-io/airgap.js-types@14.1.1

## 1.1.5

### Patch Changes

- Updated dependencies [a35dc8b]
  - @transcend-io/airgap.js-types@14.1.0

## 1.1.4

### Patch Changes

- Updated dependencies [1fdd3b5]
- Updated dependencies [1fdd3b5]
- Updated dependencies [1ed0ef6]
  - @transcend-io/internationalization@4.1.0
  - @transcend-io/airgap.js-types@14.0.1
  - @transcend-io/privacy-types@5.1.5

## 1.1.3

### Patch Changes

- 270f4f2: While this is not intended as a functional change, we’ve migrated GitHub repositories and build tooling
- Updated dependencies [270f4f2]
- Updated dependencies [270f4f2]
  - @transcend-io/airgap.js-types@14.0.0

## 1.1.2

### Patch Changes

- Updated dependencies [041d5f9]
  - @transcend-io/privacy-types@5.1.4

## 1.1.1

### Patch Changes

- d5d6170: Declare `fp-ts` as a direct runtime dependency.

  `io-ts@2.2.x` declares `fp-ts` as a peer dependency, and `@transcend-io/sdk`
  imports `io-ts` from its public surface (e.g. `preference-management/codecs`,
  `assessments/parseAssessmentDisplayLogic`). Without `fp-ts` declared on the SDK
  itself, strict resolvers (yarn-berry PnP, pnpm with strict peers) crash at
  `require('fp-ts/lib/Either')` when consumers transitively load the SDK:

  ```
  Error: io-ts tried to access fp-ts (a peer dependency) but it isn't provided
         by its ancestors; this makes the require call ambiguous and unsound.
  Required package: fp-ts (via "fp-ts/lib/Either")
  Required by: io-ts@npm:2.2.21
  Ancestor breaking the chain: @transcend-io/sdk@npm:1.1.0
  ```

  This is purely additive. It matches the `^2.16.1` constraint already used by
  `@transcend-io/cli`, `@transcend-io/privacy-types`, and `@transcend-io/type-utils`
  so consumers dedupe to a single `fp-ts` major across the workspace.

  The patch cascades to every package that depends on `@transcend-io/sdk` via
  `workspace:*` (notably `@transcend-io/mcp-server-consent` and the umbrella
  `@transcend-io/mcp`), so the next release will pick up the fix everywhere.

## 1.1.0

### Minor Changes

- 18b4321: Retry transient gateway errors on Sombra REST reads so large `transcend request export` and `transcend cron pull-identifiers` runs ride through occasional 502 / 503 / 504 / 429 / network resets from the reverse tunnel instead of aborting a chunk.
  - Add a generalised `withTransientRetry` (and `isTransientError`) helper in `@transcend-io/sdk` under `api/`. Exponential backoff with jitter, retries on known-transient message substrings (`ECONNRESET`, `ETIMEDOUT`, `bad gateway`, `gateway timeout`, etc.) _and_ known-transient HTTP status codes (408, 425, 429, 500, 502, 503, 504) so `got` HTTPErrors are caught even when their message is generic.
  - `fetchAllRequestIdentifiers` (used by `transcend request export`) now wraps `POST /v1/request-identifiers` in `withTransientRetry` with `maxAttempts: 6` and `baseDelayMs: 500`. Fixes WAL-9783.
  - `pullCronPageOfIdentifiers` (used by `transcend cron pull-identifiers`) applies the same retry wrapper around its Sombra `GET` for the same reason.
  - **Breaking:** the preference-scoped aliases `withPreferenceRetry` and `RETRY_PREFERENCE_MSGS` are removed. Callers should import `withTransientRetry` / `RETRY_TRANSIENT_MSGS` from `@transcend-io/sdk` directly (the underlying implementation is unchanged).
  - `extractErrorMessage` now summarises HTML gateway bodies (`<html>...502 Bad Gateway...</html>`) as `HTTP 502 Bad Gateway` when a status code is available, and caps raw non-JSON bodies at ~200 characters so failures surface cleanly in CLI output instead of dumping the whole HTML page.

### Patch Changes

- Updated dependencies [18b4321]
  - @transcend-io/utils@0.1.3

## 1.0.3

### Patch Changes

- f0e7400: Add `DOES_NOT_CONTAIN` attribute to `ComparisonOperator` for assessment rules, and regenerate `transcend.yml` JSON schema.
- Updated dependencies [f0e7400]
  - @transcend-io/privacy-types@5.1.3

## 1.0.2

### Patch Changes

- Updated dependencies [f252484]
  - @transcend-io/internationalization@4.0.1
  - @transcend-io/type-utils@3.0.1
  - @transcend-io/privacy-types@5.1.2
  - @transcend-io/utils@0.1.2

## 1.0.1

### Patch Changes

- ebc2e91: Migrate `@transcend-io/internationalization` into the tools monorepo and align it with the
  shared package conventions.

  Material changes:
  - the package is now built, tested, versioned, and released from the tools monorepo
  - the top-level API stays compatible, but the published filesystem layout now follows the
    monorepo's `dist/` plus `exports` structure instead of the legacy `build/` output
  - CLI, SDK, and privacy-types now consume the package from the local workspace

- 8984fb5: Migrate `@transcend-io/type-utils` into the tools monorepo as a first-party workspace package. The package now uses the monorepo's standard build, test, and export conventions while preserving the existing utility and `io-ts` helper surface for internal consumers.

  Update the dependent workspace packages to consume the monorepo-managed `@transcend-io/type-utils` package instead of the previously external dependency reference.

- Updated dependencies [ebc2e91]
- Updated dependencies [8984fb5]
  - @transcend-io/internationalization@4.0.0
  - @transcend-io/privacy-types@5.1.1
  - @transcend-io/type-utils@3.0.0
  - @transcend-io/utils@0.1.1

## 1.0.0

### Major Changes

- f7a5c54: Move enricher functions from CLI to SDK + standardize function signatures
  - Add `dsr-automation/` module to SDK: `fetchAllRequestEnrichers`, `retryRequestEnricher`, `fetchAllEnrichers`, `syncEnricher`
  - Migrate GQL definitions: `ENRICHERS`, `CREATE_ENRICHER`, `UPDATE_ENRICHER`, `INITIALIZER`, `REQUEST_ENRICHERS`, `RETRY_REQUEST_ENRICHER`, `SKIP_REQUEST_ENRICHER`
  - **BREAKING**: Standardize all new SDK function signatures to the `(client, options)` convention
    - `fetchAllRequestEnrichers`: `(client, filterOptions, opts)` → `(client, { filterBy, logger? })`
    - `fetchAllEnrichers`: `(client, { title?, logger })` → `(client, { filterBy?: { title? }, logger? })`
    - `retryRequestEnricher`: `(client, id, opts)` → `(client, { id, logger? })`
    - `syncEnricher`: `(client, syncOptions, opts)` → `(client, { input, identifierByName, dataSubjectsByName, logger? })`
  - Make `logger` optional across every SDK function; default to `NOOP_LOGGER`
  - All CLI imports updated to use `@transcend-io/sdk` directly

- 00b9d23: Move identifier & data subject functions from CLI to SDK + standardize signatures
  - Add `dsr-automation/` module to SDK: `fetchAllRequestIdentifiers`, `fetchAllRequestIdentifierMetadata`, `fetchDataSubjects`, `syncDataSubject`, `fetchIdentifiers`, `syncIdentifier`
  - **Standardize all new SDK function signatures** to the `(client, options)` convention
  - Make `logger` optional across every new SDK function; use `NOOP_LOGGER` default
  - Filters nested under `filterBy`; create/update data nested under `input`
  - All imports updated to use `@transcend-io/sdk` directly

- 896364c: Standardize SDK function signatures to follow `(client, options)` convention

  BREAKING CHANGES:
  - `fetchRequestDataSilosCount`, `fetchRequestDataSilos`, `fetchRequestDataSilo`: collapse separate filter + options params into single `options: { logger, filterBy? }`
  - `fetchRequestFilesForRequest`: collapse 4 positional params into `(client, options: { logger, pageSize?, filterBy })`
  - `fetchAllCookies`, `fetchAllDataFlows`: move `status` param into `options.filterBy.status`
  - `updateDataFlows`, `createDataFlows`, `syncDataFlows`: move `classifyService` boolean into options object
  - `loginUser`, `assumeRole`: separate logger from domain data into `(client, credentials, { logger })`
  - `fetchAllTemplates`: move `title` filter into `options.filterBy.title`
  - `fetchPromptsWithVariables`: move `promptTitles`/`promptIds` into `options.filterBy.titles`/`options.filterBy.ids`
  - `fetchAllApiKeys`: move `titles` filter into `options.filterBy.titles`
  - `fetchApiKeys`: move `client` to first param, collapse `apiKeyInputs`/`fetchAll` into options

### Minor Changes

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

- 6f2a059: feat(sdk): move data silo & datapoint GraphQL helpers to SDK
  - Move `fetchAllDataSilos`, `fetchAllDataPoints`, `fetchAllSubDataPoints`, `fetchEnrichedDataSilos` from CLI to SDK `data-inventory/` module
  - Move `syncDataSiloDependencies` from CLI to SDK `data-inventory/` module
  - Move data silo and datapoint GQL queries (`DATA_SILOS`, `DATA_SILO_EXPORT`, `DATA_SILOS_ENRICHED`, `CREATE_DATA_SILOS`, `UPDATE_DATA_SILOS`, `DATA_POINTS`, `DATA_POINT_COUNT`, `SUB_DATA_POINTS`, `SUB_DATA_POINTS_COUNT`, `SUB_DATA_POINTS_WITH_GUESSES`, `UPDATE_OR_CREATE_DATA_POINT`, `DATAPOINT_EXPORT`) from CLI to SDK
  - Move types (`DataSilo`, `DataSiloEnriched`, `DataSiloAttributeValue`, `SubDataPoint`, `DataPoint`, `DataPointWithSubDataPoint`) to SDK
  - Standardize all new SDK function signatures to `(client, options)` convention with optional `logger`
  - Delete `cli/src/lib/graphql/gqls/dataSilo.ts` and `cli/src/lib/graphql/gqls/dataPoint.ts`
  - CLI re-exports moved symbols from `@transcend-io/sdk` for backward compatibility

### Patch Changes

- a15fed8: Bump `@transcend-io/internationalization` from ^2.3.2 to ^3.0.0.
- d3f8140: fix: remove unsupported pageInfo from consent GQL queries and unused filterBy from stats queries
- Updated dependencies [a15fed8]
- Updated dependencies [8185679]
- Updated dependencies [29868af]
  - @transcend-io/privacy-types@5.1.0

## 0.1.0

### Minor Changes

- 119a47a: Move action items GraphQL functions from CLI to SDK
  - Add `assessments/` module to SDK: `fetchAllActionItems`, `fetchAllActionItemCollections`, `syncActionItems`, `syncActionItemCollections`
  - All imports updated to use `@transcend-io/sdk` directly

- d0d35a0: Move attribute, setResourceAttributes, and formatRegions functions from CLI to SDK
  - Add attribute management to `administration/` module in SDK: `fetchAllAttributes`, `syncAttribute`, `setResourceAttributes`, `formatRegions`
  - Export `attributeKey` GQL constants (`ATTRIBUTE_KEYS_REQUESTS`) from SDK for consumers
  - All imports updated to use `@transcend-io/sdk` directly

- 05716b8: Move auth, API keys, teams, and user GraphQL functions from CLI to SDK
  - Add `administration/` module to SDK: `loginUser`, `assumeRole`, `fetchAllTeams`, `syncTeams`, `fetchAllUsers`, `fetchApiKeys`, `fetchAllApiKeys`, `createApiKey`, `deleteApiKey`
  - Remove `colors` dependency from SDK - log messages are plain strings
  - All imports updated to use `@transcend-io/sdk` directly

- 1c0534e: Move business entities, vendors, and intl messages from CLI to SDK
  - Add to `data-inventory/` module in SDK: `fetchAllBusinessEntities`, `syncBusinessEntities`, `fetchAllVendors`, `syncVendors`
  - Add to `administration/` module in SDK: `fetchAllMessages`, `syncIntlMessages`
  - All imports updated to use `@transcend-io/sdk` directly

- 40c8524: Move agent GraphQL functions from CLI to SDK
  - Add `ai/` module to SDK: `fetchAllAgents`, `syncAgents`, `fetchAllAgentFiles`, `syncAgentFiles`, `fetchAllAgentFunctions`, `syncAgentFunctions`
  - Add `@types/json-schema` to SDK, normalize CLI version to `catalog:`
  - All imports updated to use `@transcend-io/sdk` directly

- 2493ea0: Move assessment fetch and GQL definitions from CLI to SDK
  - Add `fetchAllAssessments` to `assessments/` module in SDK
  - Move `gqls/assessment.ts` to SDK
  - All imports updated to use `@transcend-io/sdk` directly

- b737da6: Move assessment parsing functions from CLI to SDK
  - Add `parseAssessmentDisplayLogic` and `parseAssessmentRiskLogic` to `assessments/` module in SDK
  - All imports updated to use `@transcend-io/sdk` directly

- 415887f: Move code package fetch functions from CLI to SDK
  - Add `code-intelligence/` module to SDK: `fetchAllCodePackages`
  - Add `dsr-automation/` module to SDK: actions, templates, catalogs, silo discovery
  - Migrated: `fetchAllActions`, `syncAction`, `fetchAllTemplates`, `syncTemplate`, `fetchAllCatalogs`, `fetchAndIndexCatalogs`, `uploadSiloDiscoveryResults`, `fetchAllSiloDiscoveryResults`, `fetchActiveSiloDiscoPlugin`
  - All imports updated to use `@transcend-io/sdk` directly

- 7c3bd44: Move consent manager core functions from CLI to SDK
  - Add `consent/` module to SDK: `fetchConsentManager`, `fetchConsentManagerId`, `fetchConsentManagerExperiences`, `fetchConsentManagerAnalyticsData`, `fetchConsentManagerTheme`, `createTranscendConsentGotInstance`
  - All imports updated to use `@transcend-io/sdk` directly

- ec80f0b: Move consent manager sync & deploy functions from CLI to SDK
  - Add to `consent/` module in SDK: `syncConsentManager`, `deployConsentManager`, `updateConsentManagerToLatest`, `syncPartitions`, `fetchPartitions`
  - All imports updated to use `@transcend-io/sdk` directly

- ceb9be8: Move cookies and data flows from CLI to SDK
  - Add to `consent/` module in SDK: `fetchAllCookies`, `syncCookies`, `fetchAllDataFlows`, `syncDataFlows`
  - All imports updated to use `@transcend-io/sdk` directly

- c467daf: Move LLM and prompt fetch GraphQL functions from CLI to SDK
  - Add to `ai/` module in SDK: `fetchAllLargeLanguageModels`, `fetchAllPrompts`, `fetchPromptsWithVariables`, `fetchAllPromptGroups`, `fetchAllPromptPartials`, `fetchAllPromptThreads`
  - All imports updated to use `@transcend-io/sdk` directly

- 2669fef: Move preference-management domain logic from CLI to SDK
  - Extract 17 preference-management files (codecs, types, conflict detection, retry, consent fetching, chunking, transforms) from packages/cli into packages/sdk
  - Inject Logger interface instead of CLI's global console logger
  - Replace cli-progress bars with onProgress callbacks
  - Strip colors dependency from SDK — log messages are plain strings
  - Add io-ts and @transcend-io/type-utils as SDK dependencies

- b066787: Move processing activities and data categories from CLI to SDK
  - Add to `data-inventory/` module in SDK: `fetchAllProcessingActivities`, `syncProcessingActivities`, `fetchAllDataCategories`, `syncDataCategories`
  - All imports updated to use `@transcend-io/sdk` directly

- c467daf: Move prompt sync & run GraphQL functions from CLI to SDK
  - Add to `ai/` module in SDK: `syncPrompts`, `syncPromptPartials`, `syncPromptGroups`, `reportPromptRun`, `addMessagesToPromptRun`
  - All imports updated to use `@transcend-io/sdk` directly

- eb65725: Move processing purposes, privacy center, and policies from CLI to SDK consent module
- 01fb917: Move repository and software development kit functions from CLI to SDK
  - Add to `code-intelligence/` module in SDK: `fetchAllRepositories`, `syncRepositories`, `fetchAllSoftwareDevelopmentKits`, `syncSoftwareDevelopmentKits`
  - All imports updated to use `@transcend-io/sdk` directly

- 1d5c5b3: Rename @transcend-io/core to @transcend-io/sdk, make utils and sdk public, move GraphQL/REST API foundation and preference management fetchers into SDK
  - Rename packages/core to packages/sdk (@transcend-io/sdk)
  - Make @transcend-io/utils and @transcend-io/sdk publishable (remove private flag)
  - Add api/ module to SDK: buildTranscendGraphQLClient, makeGraphQLRequest, createSombraGotInstance with Logger DI
  - Add preference-management/ module to SDK: fetchAllPurposes, fetchAllPreferenceTopics, fetchAllPurposesAndPreferences, fetchAllIdentifiers, createPreferenceAccessTokens
  - Move bluebird map/mapSeries wrapper from CLI to @transcend-io/utils

- d777dd4: Add preference upload types and helpers to SDK
  - Add FileFormatState codec (schema-only CSV column mapping without upload receipts)
  - Add RequestUploadReceipts codec (tracks upload progress and results)
  - Add loadReferenceData helper (fetches purposes, topics, identifiers in parallel)
  - Add getPreferenceIdentifiersFromRow helper (extracts identifiers from a CSV row)
  - Add getUniquePreferenceIdentifierNamesFromRow helper (extracts unique identifiers from a CSV row)

### Patch Changes

- cac80a5: Add publint
- Updated dependencies [f08af44]
- Updated dependencies [3aefc21]
- Updated dependencies [c072e20]
- Updated dependencies [415887f]
- Updated dependencies [6909387]
- Updated dependencies [2669fef]
- Updated dependencies [cac80a5]
- Updated dependencies [1d5c5b3]
- Updated dependencies [7816fc0]
  - @transcend-io/privacy-types@5.0.1
  - @transcend-io/utils@0.1.0
