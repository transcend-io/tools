# @transcend-io/cli

## 13.16.0

### Minor Changes

- eea4d7b: `transcend consent upload-preferences` and `transcend migration sync-ot` now exit with code 1 when some records fail. Both commands still process every record first. They used to exit with code 0, so scripts could not detect a partial failure.

  `transcend migration sync-ot --source=file` also no longer stops at the first invalid assessment.

- 44d52d8: `transcend consent delete-preference-records` now retries a rate-limited request for about two minutes instead of about one second. The API resets its limit every minute, so the old retries could not succeed.

  The command also exits with code 1 when some records are not deleted. It still processes every record first. It used to exit with code 0.

### Patch Changes

- eb02529: Fix `transcend admin generate-api-keys` failing or using the wrong organization when you generate keys across several organizations. The command now uses a new session for each organization. `assumeRole` in the SDK now returns the cookie to use after the role change.
- 3ebe652: `transcend consent upload-preferences` now reports how many rows it skipped. The summary always showed `Skipped:0` after an upload, because the command cleared the skipped rows from the receipt before it counted them. The receipt file now also keeps the skipped rows.
- 3377f28: Fix several privacy request commands:
  - `transcend request upload` now prints why each row failed. It used to print only the number of errors.
  - `transcend request system mark-request-data-silos-completed` now skips requests that have no job on the data silo, and lists them. It used to stop at the first one.
  - `transcend request preflight pull-identifiers` now returns only requests that wait for manual enrichment. It used to return every request in the enrichment step.
  - `transcend request preflight push-identifiers` now shows the real error when the connection fails.

- 0724b6a: Fix several inventory commands:
  - `transcend inventory derive-data-silos-from-data-flows-cross-instance` no longer crashes when the folder has data flows.
  - Both `derive-data-silos-from-data-flows` commands now label a service as `Site Tech` when none of its data flows use the `SaleOfInfo` purpose. They used to label every service as `Ad Tech`.
  - `transcend inventory pull-datapoints` and `pull-unstructured-discovery-files` now write the header row when there are no results. They used to write an empty file.

- 6e52360: The consent deploy preview no longer reports pending changes for values that every deploy sets, such as the deployment ID and sample rates. A bundle with no real changes now shows no changes.
- Updated dependencies [eb02529]
- Updated dependencies [6e52360]
  - @transcend-io/sdk@5.1.0

## 13.15.3

### Patch Changes

- dbe3eb1: Harden git subprocess calls used when resolving changed files and scan paths so untrusted file names and paths cannot be interpreted by a shell.

## 13.15.2

### Patch Changes

- 7c626d2: The pure preference CSV row-mapping helpers, codecs, and types now live in the new `@transcend-io/preference-upload-core` package instead of `@transcend-io/sdk`, so other services can import them directly instead of copying them.

  **Breaking change:** `@transcend-io/sdk` no longer exports the moved helpers, codecs, and types (including `buildConsentChunks`, `getPreferenceUpdatesFromRow`, `FileFormatState`, `PreferenceTopic`, `PreferenceTopicSyncInput`, and `PurposeInput`). Import them from `@transcend-io/preference-upload-core` instead — for example, change `import { buildConsentChunks } from '@transcend-io/sdk'` to `import { buildConsentChunks } from '@transcend-io/preference-upload-core'` and add `@transcend-io/preference-upload-core` as a dependency. The CLI now imports the helpers from the new package directly; its commands are unchanged.

- f9beae3: Added shared preference CSV row mapping (`mapPreferenceRowToUpdate`), cell resolution, ISO date normalization, and row validation to `@transcend-io/preference-upload-core`.

  Row mapping and validation now share one set of rules. Cells trim before mapping. Blank and null-like values count as no value. Values with no mapping entry are rejected, including option slugs with no entry. Birth dates must be real calendar dates. Timestamps must be ISO dates, and blank timestamp cells fall back to the import creation time. Timestamps with no offset are now read as UTC instead of the host timezone (for example, `2026-01-15T10:00:00` on a machine in New York now uploads five hours earlier than before), so check offset-less cells before upgrading. Two columns that disagree on a purpose enabled value, or on one topic's value, fail the row instead of the last column winning. Columns for the same multi-select topic merge into one entry. Identifier values are trimmed and stored without null-like text, identifiers-only columns never map as purposes, and a row with no surviving identifiers fails instead of producing a keyless update. Error messages name the column and purpose and never include cell or row values.

  `getPreferenceUpdatesFromRow` keeps its signature and now follows the same rules. `getPreferenceIdentifiersFromRow` and `getPreferenceMetadataFromRow` are removed; use `mapPreferenceRowToUpdate` instead, which extracts identifiers and metadata from the row as part of mapping. Their error messages changed, and purposes with no surviving preferences no longer carry an empty `preferences` list. In `@transcend-io/sdk`, `buildPendingUpdates` now uses the shared mapper, so the rules above apply there too.

  Migration: these exports are no longer available from `@transcend-io/sdk`: `validatePreferenceCsvRowsAgainstConfig`, `looksNull`, `PreferenceTopicLike`, `PreferenceImportValidationIssue`, `PreferenceImportValidationIssueCode`, `PreferenceImportValidationResult`, `isIsoDateOrDateTime`, `PreferenceImportConfig`, and `decodePreferenceImportConfig`. Import them from `@transcend-io/preference-upload-core` instead; `validatePreferenceCsvRowsAgainstConfig` keeps the same calling convention, with stricter rules. Issue row numbers also changed: header issues now use row 1 (was 0) and the first data row is row 2 (was 1), so code that matches issues to file lines by row number will be off by one until it adjusts. If validation starts rejecting rows that used to pass only because a cell already matched an option slug, add a mapping entry for that value in the import config. If code matched on the old error message text, match on the column and purpose names instead.

- Updated dependencies [7c626d2]
- Updated dependencies [f9beae3]
  - @transcend-io/preference-upload-core@0.1.0
  - @transcend-io/sdk@5.0.0

## 13.15.1

### Patch Changes

- c113702: Export `looksNull` from `@transcend-io/sdk` and use it in the CLI preference CSV parser. The parser deletes its own copy of the null values set. Behavior stays the same.
- Updated dependencies [c113702]
  - @transcend-io/sdk@4.14.0

## 13.15.0

### Minor Changes

- e968da8: Add `transcend consent init` to pull consent-manager, consent-sites, data-flows, cookies, and purposes into a new transcend.yml for consent-as-code workflows.

## 13.14.3

### Patch Changes

- 15508b7: Example command dates from `getExampleDate` now parse `MM/DD/YYYY` inputs as UTC calendar dates. Ranges such as January 1 to March 1 stay in order on machines east of UTC instead of shifting a day earlier in UTC.
- Updated dependencies [ed57317]
  - @transcend-io/sdk@4.13.0

## 13.14.2

### Patch Changes

- 7c44c5e: Add `ConsentDeployWebhookFailed` to the `ActionItemCode` enum so failing Consent Manager deploy webhooks can surface as action items. Regenerate the CLI `transcend.yml` JSON schema so the new code is reflected.
- Updated dependencies [7c44c5e]
  - @transcend-io/privacy-types@8.0.1

## 13.14.1

### Patch Changes

- Updated dependencies [b6a9a33]
  - @transcend-io/privacy-types@8.0.0
  - @transcend-io/sdk@4.11.1

## 13.14.0

### Minor Changes

- 8df4939: Add the `transcend auditor test` command: it runs each `web-auditor-tests` entry (or only the titles named with `--title`) through the Web Auditor, checks the results against each test's assertions, prints one summary line per test with a link to the run, optionally writes a JSON report with `--reportFile`, and exits non-zero when any test fails or errors, so CI can gate on audit results. If you do not add a `web-auditor-tests` section, nothing changes.

## 13.13.1

### Patch Changes

- 3d8bcf0: Internal build tooling update. The published types are unchanged, and now keep doc comments on object members that earlier builds dropped.
- Updated dependencies [b4c3faf]
  - @transcend-io/custom-function-types@0.2.1

## 13.13.0

### Minor Changes

- 089e0ed: Extend `transcend inventory pull --merge`: preserve `<<parameters...>>` tokens in the existing file and schema-check the merged result before writing, union pulled `consentSites` hosts into `consent-manager.domains` (ports stripped), and add `--overlayFile` to carry `teams`, `owners`, and `attributes` from a second file onto rows with the same identity in any section that has one. Empty overlay label lists count as unset. This supports scheduled pulls that rebase an open bot pull request branch.

## 13.12.1

### Patch Changes

- 029c013: Add the `web-auditor-tests` section to the `transcend.yml` file format: each entry defines a Web Auditor scan of a URL with optional pass or fail assertions. This adds the shared auditor enums, the file codecs, and the inventory resource registration (with refreshed JSON schema and CLI docs). Syncing these entries with Web Auditor schedules and running them on demand follow in the next change in this stack. The generic MCP config tools pick up the new section name; the `config_push` description is shortened to keep the tool list within its size budget (wording only). If you do not add a `web-auditor-tests` section, nothing changes.
- Updated dependencies [2073282]
- Updated dependencies [029c013]
  - @transcend-io/sdk@4.7.0
  - @transcend-io/privacy-types@7.12.0

## 13.12.0

### Minor Changes

- 85ec645: Add `auditAnonymousConsent` to the `consent-manager` block in `transcend.yml`. Push sends it through `updateLoadOptions`; pull returns the current setting. When on, airgap.js records each confirmed consent change for anonymous visitors. Turning it on requires the anonymous visitor consent history feature on the organization.

### Patch Changes

- Updated dependencies [85ec645]
  - @transcend-io/sdk@4.5.0
  - @transcend-io/privacy-types@7.11.0

## 13.11.1

### Patch Changes

- 4e1fc33: Preference uploads can now stamp a `sourceSystem` label on every purpose (`--sourceSystem`), set `options.mergeRecordsOnConflict` (`--mergeRecordsOnConflict`), and map CSV columns to the record `locale` and `birthDate` during `configure-preference-upload`.
- Updated dependencies [4e1fc33]
  - @transcend-io/sdk@4.4.1

## 13.11.0

### Minor Changes

- 41539eb: Add `transcend inventory merge` to combine transcend.yml files with conflict detection, and `--merge` on `inventory pull` to sync pulled sections into an existing file.
- 674e2bb: Opt-in directory-based preference uploads with worker pool, schema config, and chunked CSV handling. Single-file `--file` uploads keep the legacy interactive mapper.

  ## Behavior changes for existing `--directory` users

  If you already upload with `--directory` and change nothing, your commands keep working, but review these differences:
  - **No schema yet, no pool:** when no `configure-preference-upload` config exists and `--regenerate` is not passed, each file falls back to the legacy per-file interactive upload with a deprecation warning, instead of exiting. Once a config exists (or with `--regenerate`), directory runs use the worker pool.
  - **`--concurrency` changed meaning:** it previously set the number of in-process uploads (default 10). It now sets the number of worker processes (default: your CPU core count), and each process runs up to `--uploadConcurrency` uploads at once (default 25). An unchanged command can therefore send substantially more API traffic and hit rate limits sooner. Lower `--concurrency` or `--uploadConcurrency` to stay near your previous traffic.
  - **Auto-chunking is on by default:** pool runs split CSVs larger than `--chunkSizeMB` (default 11 MB) into `<name>_chunk_*.csv` files written next to your originals. Originals stay on disk and are not uploaded. Pass `--chunkSizeMB 0` to disable chunking.

  Receipts stay where they were: the default receipts folder remains `./receipts` unless you pass `--receiptFileDir`.

  ## Migrating
  1. Run `transcend consent configure-preference-upload` once to create the schema config, or pass `--regenerate` on the upload command, so directory runs use the worker pool instead of the legacy fallback.
  2. Check your `--concurrency` and `--uploadConcurrency` values against the new meaning above.
  3. Confirm `--receiptFileDir` (default `./receipts`), and pass `--chunkSizeMB 0` if you don't want chunk files written into your input directory.

### Patch Changes

- Updated dependencies [72ce8d3]
  - @transcend-io/sdk@4.4.0

## 13.10.2

### Patch Changes

- 95b6a7d: Adds internal preference-upload worker pool modules and upload plan helpers for upcoming directory upload wiring (no new CLI commands in this release). Preference batch uploads also retry 503 responses in place, honor rate-limit retry delay, and fail the whole batch on 401/403 instead of splitting into single-record requests.
- Updated dependencies [95b6a7d]
  - @transcend-io/sdk@4.3.3

## 13.10.1

### Patch Changes

- 303711b: Add `AttributeSupportedResourceType.ConsentSitePath` so consent site path nodes can use custom fields. Regenerate CLI transcend.yml JSON schemas to match.
- Updated dependencies [303711b]
- Updated dependencies [c948bd7]
  - @transcend-io/privacy-types@7.10.0

## 13.10.0

### Minor Changes

- 388b31b: Add `transcend consent configure-preference-upload` to interactively build a reusable FileFormatState column-mapping config for preference CSV uploads.

## 13.9.6

### Patch Changes

- a1cc1ff: No user-facing CLI behavior yet; adds internal preference-upload CSV parsers for persisted file-format column mappings.
- Updated dependencies [93bafd0]
  - @transcend-io/airgap.js-types@14.10.1

## 13.9.5

### Patch Changes

- 48a5ca5: Fix `transcend custom-functions check` on Deno 2.9. The Exports check now reads Deno 2.9 documentation output, so it no longer reports a missing default export. The Lint check now allows inline `npm:` and `jsr:` imports, which Custom Functions need because import maps are not deployed.

## 13.9.4

### Patch Changes

- 113b781: Internal groundwork for multi-identifier preference uploads. No change to existing commands.

## 13.9.3

### Patch Changes

- af24ab6: Add preference upload helpers to the SDK. `uploadChunkWithSplit` uploads preference batches with retries and split fallback. `buildPendingUpdates` turns mapped CSV rows into Preference Store updates. The `PreferenceUploadProgress` type and `NONE_PREFERENCE_MAP` constant are now exported too.
- Updated dependencies [2a3ffe2]
- Updated dependencies [af24ab6]
  - @transcend-io/airgap.js-types@14.8.0
  - @transcend-io/sdk@4.1.0

## 13.9.2

### Patch Changes

- 09e43c6: `transcend inventory push` now syncs preflight checks that reference a data silo (`data-silo-title`) after data silos. A Custom Function or database preflight check can now be pushed in the same file as the data silo it uses.
- Updated dependencies [4191609]
- Updated dependencies [09e43c6]
  - @transcend-io/privacy-types@7.9.0
  - @transcend-io/sdk@4.0.1

## 13.9.1

### Patch Changes

- Updated dependencies [3307855]
- Updated dependencies [c9c3057]
  - @transcend-io/airgap.js-types@14.7.0
  - @transcend-io/sdk@4.0.0
  - @transcend-io/privacy-types@7.8.0

## 13.9.0

### Minor Changes

- aa5e8bb: Add `transcend consent rollback` to roll Consent Manager bundles back to a prior airgap.js version. The SDK adds `rollbackConsentManager` and rollback lookup helpers.

### Patch Changes

- 6bd42eb: Add `AirgapModuleName` and related consent manager airgap bundle module enums. These mirror the GraphQL `RollbackAirgapBundleInput` module fields shared with transcend-io/main.
- Updated dependencies [6bd42eb]
- Updated dependencies [aa5e8bb]
- Updated dependencies [6bd42eb]
  - @transcend-io/airgap.js-types@14.5.0
  - @transcend-io/privacy-types@7.4.1
  - @transcend-io/sdk@3.8.0
  - @transcend-io/internationalization@4.3.0

## 13.8.0

### Minor Changes

- c1dd80d: Add `--expectBundleId` and `--resources` to `transcend inventory push`. `--expectBundleId` stops the push, before the preview, when the consent manager bundle id of the organization differs or the organization has no consent manager. `--resources` pushes only the named top-level sections of the file, using the same names as `inventory pull --resources`.

### Patch Changes

- Updated dependencies [08e77a6]
  - @transcend-io/privacy-types@7.4.0
  - @transcend-io/airgap.js-types@14.4.0
  - @transcend-io/sdk@3.7.1

## 13.7.1

### Patch Changes

- 02fac5a: Clarified that `inventory push` respects `consent-manager.version` in `transcend.yml` and does not upgrade airgap.js; that upgrade is `consent update-consent-manager` only.

## 13.7.0

### Minor Changes

- e65594d: Add `transcend inventory check` to validate a transcend.yml offline, with opt-in consent site and tracker rules.

### Patch Changes

- Updated dependencies [e65594d]
  - @transcend-io/sdk@3.7.0

## 13.6.0

### Minor Changes

- 39efde0: Add `transcend consent deploy` to deploy the Consent Manager bundle without changing the airgap.js version. Optional `--wait` polls deploy state until completion. The SDK adds `fetchConsentManagerDeployState` and `waitForConsentManagerDeploy`.
- f252621: Add `transcend consent preview-deploy` to show pending consent manager deploy changes before you deploy.
- 3833044: Add `isJunk` to `data-flows` and `cookies` and `includeInMetadata` to `consent-sites` in transcend.yml push and pull.

### Patch Changes

- 31d0dfa: Document consent as code in the `inventory push` and `consent update-consent-manager` readmes, and add a consent-as-code example. Fix CLI example YAML (`consent-manager-domains.yml`, `preflights.yml`, `us-state-consent-experience.yml`) so they decode, and add a test that every example decodes.
- Updated dependencies [39efde0]
- Updated dependencies [f132514]
- Updated dependencies [3833044]
  - @transcend-io/sdk@3.6.0

## 13.5.0

### Minor Changes

- 9b34876: Support consent manager deployment webhook URL and headers in transcend.yml inventory push and pull.
- 63e5999: Support consent manager `reportOnly` in transcend.yml inventory push and pull.

### Patch Changes

- Updated dependencies [9b34876]
- Updated dependencies [63e5999]
  - @transcend-io/sdk@3.5.0

## 13.4.3

### Patch Changes

- 1f2072c: Align airgap.js-types with main ag-types for policy-update events and pending-event block() serialization. Add UserOrderField, AssessmentFormRawOrderField, and OPAExplainMode to privacy-types and consume them in admin and assessment MCP tools and policy CLI explain flags.
- Updated dependencies [1f2072c]
  - @transcend-io/airgap.js-types@14.3.0
  - @transcend-io/privacy-types@7.3.0

## 13.4.2

### Patch Changes

- d80abc6: Link the Policy Engine documentation from the bundled Policy Engine agent skill.
- Updated dependencies [87ce10b]
  - @transcend-io/privacy-types@7.2.0

## 13.4.1

### Patch Changes

- f70a436: Config push and consent deploy now show a short summary of pending changes in the human confirmation prompt. New read-only tools `config_preview_push` and `consent_preview_deploy` return full diffs for agents to show in chat before running the gated tools.
- 3214d5b: Pushing selected `transcend.yml` sections is safer when keys are minted with only section scopes.
  - Data silo, preflight, and processing-activity pushes now include the view scope needed to resolve referenced data subjects. Missing subjects are no longer auto-created unless the push includes a `data-subjects` section.
  - SDK helpers throw errors instead of calling `process.exit`, so servers and MCP hosts are not killed on validation failures.
  - Data category sync reports per-item errors and no longer crashes the batch when one create fails.
  - Data silo batch updates retry per silo when a chunk fails, so one bad silo does not block the rest.

  If you push data silos that reference new data subject types without a `data-subjects` section, add those subjects to the yaml first.

- ef4a7ba: Org config copy now pulls and pushes DSR workflow associations: linked data silos, preflight checks, and intake identifiers in `transcend.yml`.
- Updated dependencies [2ec345c]
- Updated dependencies [23bdda1]
- Updated dependencies [f4c51c9]
- Updated dependencies [5110643]
- Updated dependencies [f70a436]
- Updated dependencies [460eb96]
- Updated dependencies [353a73d]
- Updated dependencies [6eb83b5]
- Updated dependencies [8bd784e]
- Updated dependencies [faada80]
- Updated dependencies [3214d5b]
- Updated dependencies [ef4a7ba]
  - @transcend-io/sdk@3.4.0
  - @transcend-io/privacy-types@7.1.2

## 13.4.0

### Minor Changes

- 530f513: Preview changes before you apply them. `transcend inventory push --dryRun` lists what a push would create, update, or delete, including changes you did not write in the file, and changes nothing. `transcend inventory pull --dryRun` shows how the file would change without writing it. Add `--json` to push for machine-readable output.
- 1b190bd: `transcend pull` now writes the Airgap prefix modules attached to your consent manager bundle to `consent-manager.prefixModules` in `transcend.yml`. Each entry has the module name, catalog, version, and a string-to-string config map. This field is pull only: `transcend push` ignores it.

  `@transcend-io/privacy-types` exports shared prefix module catalog and config types.

### Patch Changes

- f7b3d3a: `transcend inventory pull` now writes data silo business entities as `businessEntityTitles`, so pushing a pulled file keeps those links.

  The SDK adds `planPush` and `renderPushPlan` to compare a `transcend.yml` with your organization and list what a push would create, update, or delete.

- Updated dependencies [286ddd2]
- Updated dependencies [f7b3d3a]
- Updated dependencies [530f513]
- Updated dependencies [1b190bd]
  - @transcend-io/privacy-types@7.1.0
  - @transcend-io/sdk@3.2.0

## 13.3.0

### Minor Changes

- 18ddf25: Add a `consent-sites` section to `transcend.yml`. You can now manage the hosts that Airgap discovers, including their description, owners, teams, and attributes, with `transcend inventory pull --resources consentSites` and `transcend inventory push`. The existing `consent-manager.domains` list is unchanged. Pulling needs the View Consent Manager scope and pushing needs Manage Consent Manager.

### Patch Changes

- Updated dependencies [18ddf25]
  - @transcend-io/sdk@3.1.0

## 13.2.1

### Patch Changes

- 7f568ab: Remove `PROMPT_MANAGER` from `TranscendProduct` and reassign prompt-related API scopes to Data Inventory and Structured/Unstructured Discovery product lines. Regenerate `transcend.yml` JSON schemas.
- Updated dependencies [fb660b4]
- Updated dependencies [7f568ab]
  - @transcend-io/privacy-types@7.0.0
  - @transcend-io/airgap.js-types@14.2.51
  - @transcend-io/sdk@3.0.1

## 13.2.0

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

- Updated dependencies [08b28b8]
- Updated dependencies [f99575b]
- Updated dependencies [1bb32a0]
- Updated dependencies [d3584ee]
- Updated dependencies [3fb7e15]
  - @transcend-io/sdk@3.0.0

## 13.1.1

### Patch Changes

- 5bd03e2: Share the Privacy Center access token format from privacy-types.
- Updated dependencies [5bd03e2]
  - @transcend-io/privacy-types@6.8.0
  - @transcend-io/sdk@2.2.1

## 13.1.0

### Minor Changes

- 62eb047: Add a SHORT token format for preference access links.

### Patch Changes

- Updated dependencies [2e995fd]
- Updated dependencies [62eb047]
  - @transcend-io/type-utils@3.3.0
  - @transcend-io/sdk@2.2.0

## 13.0.8

### Patch Changes

- 4e9549d: Add `ServerWebhookAwaitingCallback` to the `ActionItemCode` enum so server webhook integrations that accept jobs but never call back can surface as action items. Regenerate the CLI `transcend.yml` JSON schema so the new code is reflected.
- Updated dependencies [4e9549d]
  - @transcend-io/privacy-types@6.6.1

## 13.0.7

### Patch Changes

- 974478c: Add an API key scope to call Sombra-hosted LLM classification endpoints.
- Updated dependencies [974478c]
  - @transcend-io/privacy-types@6.6.0

## 13.0.6

### Patch Changes

- a0d513d: Narrowed use of Got types to only the relevant got methods
- Updated dependencies [a0d513d]
  - @transcend-io/sdk@2.1.17

## 13.0.5

### Patch Changes

- da79134: Use workspace protocol to reference secret value package
- Updated dependencies [7441a42]
- Updated dependencies [12989f1]
- Updated dependencies [88087f0]
  - @transcend-io/secret-value@2.0.0
  - @transcend-io/internationalization@4.2.0

## 13.0.4

### Patch Changes

- 325a9c5: Remove query-string in favor of URLSearchParams

## 13.0.3

### Patch Changes

- dea8763: Add integration owner-approval action item codes (`RequestDataSiloNeedsApproval` / `RequestDataSiloNeedsApprovalAssigned`) and an `ApproveAssignedIntegrationRequests` scope so assigned owners can approve or reject privacy request processing for their integrations without needing broader Manage Assigned Integrations access. Regenerate the CLI `transcend.yml` JSON schema so the new codes and scope are reflected.
- Updated dependencies [dea8763]
  - @transcend-io/privacy-types@6.4.0

## 13.0.2

### Patch Changes

- 393020f: Ensure all prod dependencies use caret (^) SemVer ranges
- Updated dependencies [393020f]
  - @transcend-io/airgap.js-types@14.2.48
  - @transcend-io/privacy-types@6.3.1
  - @transcend-io/utils@0.3.3
  - @transcend-io/sdk@2.1.16

## 13.0.1

### Patch Changes

- 7140d27: Add the missing `transcend.yml` JSON schema for CLI v13. Version Packages now regenerates that versioned schema when the CLI major bumps.

## 13.0.0

### Major Changes

- 8d8efe3: **Breaking:** Rename the Policy Engine verification gate from `transcend policy lint` to `transcend policy check`. Use `transcend policy lint` for OPA formatting and Regal only.

  Migration:
  - Replace `transcend policy lint` (CI, scripts, VS Code tasks) with `transcend policy check` for the full gate (manifest, formatting, strict OPA check, Regal, and tests).
  - Keep or switch to `transcend policy lint` when you only want formatting + Regal (`--fix` still repairs OPA formatting).
  - Re-run `transcend policy init --editor` / `--ci` (or `policy new`) to refresh generated VS Code tasks and GitHub Actions; legacy `policy: lint*` tasks are migrated to `policy: check*`.

### Patch Changes

- f02f57e: Generate more compact JSON schemas by reusing shared codecs with local references. A shared locale codec is now available from `@transcend-io/privacy-types`.
- Updated dependencies [f02f57e]
  - @transcend-io/privacy-types@6.3.0
  - @transcend-io/type-utils@3.2.0
  - @transcend-io/airgap.js-types@14.2.47
  - @transcend-io/custom-function-types@0.2.0
  - @transcend-io/sdk@2.1.15
  - @transcend-io/utils@0.3.2

## 12.1.5

### Patch Changes

- Updated dependencies [e819811]
- Updated dependencies [e819811]
  - @transcend-io/type-utils@3.1.0
  - @transcend-io/airgap.js-types@14.2.46
  - @transcend-io/privacy-types@6.2.1
  - @transcend-io/sdk@2.1.14
  - @transcend-io/utils@0.3.1
  - @transcend-io/custom-function-types@0.2.0

## 12.1.4

### Patch Changes

- 1919505: Resolve Policy Engine bundles and versions by name via list filters instead of paginating full listings. Look up versions by UUID on the nested bundle route used by download (not the flat policy-bundle-versions path).

## 12.1.3

### Patch Changes

- eb1f9bc: Generated Policy Engine and Custom Functions GitHub Actions workflows no longer double-run on pull request updates. `push` is limited to `main`; PR validation still runs via `pull_request`.

  If you already have a generated workflow, update its `push` trigger to include `branches: [main]`, or remove the workflow and re-run `policy init` / `custom-functions init` with CI enabled.

## 12.1.2

### Patch Changes

- Updated dependencies [3ae909e]
  - @transcend-io/privacy-types@6.2.0
  - @transcend-io/airgap.js-types@14.2.45
  - @transcend-io/custom-function-types@0.2.0
  - @transcend-io/sdk@2.1.13

## 12.1.1

### Patch Changes

- 0f58125: Add optional `workflowConfigId` CSV column support to `transcend request upload` so callers can target a workflow config explicitly.

## 12.1.0

### Minor Changes

- 8e496d4: `policy new` writes each bundle's input JSON Schema as `input.schema.json` inside the publish directory (for example `permissions-bundle/input.schema.json`) instead of a shared workspace `schemas/` folder. VS Code setup no longer sets `opa.schema`; Permissions templates point `json.schemas` at the published schema URL so editor validation tracks the live contract. Pass `--schema` with the local file path when type-checking input during `policy eval` / `policy test`.
- 08e6e29: `policy new` can set a local publish folder with `--bundle-dir` independently of the package root (`--name`). Defaults remain `{name}-bundle/`. Help text clarifies workspace vs local bundle path vs remote `--remote-bundle-name`.
- b5690fd: Policy Engine API commands rename `--bundle-name` to `--remote-bundle-name` so it is clearly distinct from the local bundle directory path (and from `policy new --bundle-dir`).

  ### Migration

  Replace `--bundle-name` with `--remote-bundle-name` on:
  - `policy publish`
  - `policy activate`
  - `policy deactivate`
  - `policy download`
  - `policy versions`

### Patch Changes

- 4726631: Scaffold `@transcend-io/mcp-server-policy` and share Policy Engine bundle size limits from `@transcend-io/utils`.

  The new MCP package provides the Policy Engine server shell (OAuth scopes, client helpers, and error formatting). Bundle upload limits (`MAX_BUNDLE_COMPRESSED_BYTES` / `MAX_BUNDLE_DECOMPRESSED_BYTES`) now live in `@transcend-io/utils` so the CLI and MCP server share one source of truth.

- 7d1754d: `policy eval` now ignores local `*_test.rego` files by default (same as lint/publish), so local Evaluate matches production bundles that do not ship tests.
- 7d1754d: Scaffolded policy `.manifest` files now record `metadata.transcend.io.templateVersion` with the `@transcend-io/cli` version that generated the template.
- Updated dependencies [4726631]
  - @transcend-io/utils@0.3.0
  - @transcend-io/sdk@2.1.12

## 12.0.0

### Major Changes

- 598e5b6: Breaking: Policy bundle uploads now require an OPA `.manifest` file — `manifest.json` is no longer accepted. The CLI no longer renames `.manifest` to `manifest.json` when packing the upload tarball; `.manifest` is used end to end. Rename any remaining `manifest.json` files to `.manifest`.
- 868a0c6: Breaking: `policy init` now scaffolds an **empty multi-bundle workspace** (shared Regal config and README only — no bundles or Rego). Add bundles with the new `policy new` command.

  ### New: `transcend policy new`

  Adds a publishable `{name}-bundle/` directory to an initialized workspace from a template:
  - **Generic** — a fail-closed teaching entrypoint (default root: `example`)
  - **Permissions** — a Permission API starter with purpose preference resolution (default root: `permissions`)

  ```sh
  transcend policy init
  transcend policy new --template generic --name example --yes
  transcend policy new --template permissions --name permissions --yes
  ```

  `policy new` merges the root into `.regal/config.yaml`, creates bundle files, input schemas, and a gitignored local `input.json` (copy of the example). It also updates VS Code settings and lint tasks when `.vscode` is present.

  `policy lint` and `policy test` now run `opa test -b` (bundle mode) so local `input.json` next to `input.example.json` no longer causes a merge error.

  `policy lint` and `policy test` default to the workspace (`transcend/policy`) and run against **every** immediate child that contains a `.manifest`. Pass one bundle path to target a single unit. Strict OPA checks use Rego v1 (no `--v0-compatible`).

  `policy eval` and `policy publish` require an explicit bundle directory (one-bundle operations — no default path).

  `policy eval` uses `--package` for the OPA query (renamed from `--pkg`) and forwards curated `opa eval` options (`--format`, `--schema`, `--explain`, `--stdin-input`, `--metrics`, `--instrument`, `--profile`, `--timeout`, `--var-values`, `--show-builtin-errors`). Exit-on-result flags like OPA’s `--fail` are not exposed — production Evaluate uses the Data API (deny is a successful evaluation). `policy test` forwards `--format`, `--verbose`, `--run`, `--coverage`, `--threshold`, `--timeout`, `--var-values`, `--explain`, `--schema`, and `--exit-zero-on-skipped` while keeping `-b` and `--fail-on-empty` owned by the CLI.

  Generated Policy Engine CI and Regal config now pin **OPA 1.18.2** (Regal 0.42.0 capabilities). Help text distinguishes the **workspace** directory (`init` / `new` / `lint` / `test`) from a **bundle** directory (`eval` / `publish`).

  ### Migration
  - `policy init` no longer creates `example-bundle/` or any Rego — run `policy new` after init.
  - `policy lint` / `policy test` with no args cover all `.manifest` bundles under `transcend/policy`.
  - `policy new` still scaffolds directories as `{name}-bundle/`; that suffix is a layout convention, not a discovery requirement.
  - `policy new` merges the new root into existing `.regal/config.yaml` without wiping custom Regal settings; invalid `project.roots` fail instead of resetting.
  - `policy eval` and `policy publish` no longer default to `transcend/policy/example-bundle` — pass the bundle directory explicitly.
  - `policy eval --pkg` is now `--package`.
  - Upgrade local/CI OPA to 1.18.2 (and Regal to ≥ 0.42.0 for the generated capabilities pin).
  - If you already use a flat `transcend/policy` publish directory, move the Rego tree and `.manifest` into a child publish directory (or pass that path explicitly).

- ed6319d: Breaking: Policy projects now use an OPA `.manifest` file instead of `manifest.json`.

  Rename existing `manifest.json` files to `.manifest`. `policy init` generates the OPA schema shape (including `roots` and `rego_version`), and editor setup associates `.manifest` with JSON.

- 7c9d69a: Breaking: unify Custom Function project selection across local development and deployment commands.

  `custom-functions push` now accepts the project directory positionally, defaults to `transcend/custom-functions`, and uses `--manifest` for an explicit manifest path. Replace existing `custom-functions push --file=path/to/transcend-functions.yml` invocations with `custom-functions push --manifest=path/to/transcend-functions.yml`.

  `custom-functions list` and `custom-functions push` also support `--json` for structured automation output.

- 794fa41: Breaking: use one consistent command shape across Policy Engine workflows.

  `policy init`, `lint`, `test`, `eval`, and `publish` now accept the Policy project directory positionally and default to `transcend/policy`. Replace `--dir=./policies` or `--bundle=./policies` with a positional directory such as `transcend policy lint ./policies`.

  Policy commands using `--json` now reserve stdout for valid JSON and do not prompt. Pass `--yes` with `policy publish --json` when creating a new bundle.

### Minor Changes

- 1d3e65d: Clarify how Permissions vs generic policy bundles are distinguished at publish time: scaffolded `.manifest` files now include `metadata.transcend.io.template`, docs explain that Permissions API only loads the remote bundle named `permissions`, and `policy publish` soft-warns when `--bundle-name` disagrees with that convention.

### Patch Changes

- 22916a2: Internal typing improvements for shared CLI parameter definitions. No user-facing changes.
- b86b173: Publish the Permissions API OPA input schema at `packages/cli/schema/permissions-policy-input.json`, generated from the `@transcend-io/privacy-types` codec. `policy new --template permissions` scaffolds from that published contract (including Preference Store-style purpose slugs like `Analytics`).
- Updated dependencies [b86b173]
- Updated dependencies [20b054b]
  - @transcend-io/privacy-types@6.1.0
  - @transcend-io/airgap.js-types@14.2.44
  - @transcend-io/custom-function-types@0.2.0
  - @transcend-io/sdk@2.1.11

## 11.0.0

### Major Changes

- 3bc8980: Remove the unused `BusinessEntityNeedsDocumentation` / `BUSINESS_ENTITY_NEEDS_DOCUMENTATION` action item code. The product feature was already disabled and is being deleted; configs that still reference this value should drop it.

  **Migration:** Remove any `BUSINESS_ENTITY_NEEDS_DOCUMENTATION` entries from `transcend.yml` action-item configuration before upgrading.

### Patch Changes

- 8695da7: Add `ConsentSiteTelemetryStale` to the `ActionItemCode` enum so Consent Manager sites with stale telemetry can surface as action items. Regenerate the CLI `transcend.yml` JSON schema so the new code is reflected.
- 1f35e6f: Inventory pull for multi-Sombra organizations fetches `sombra-id` from the bulk data silos query instead of one extra request per silo.
- Updated dependencies [8695da7]
- Updated dependencies [3bc8980]
- Updated dependencies [1f35e6f]
  - @transcend-io/privacy-types@6.0.0
  - @transcend-io/sdk@2.1.10
  - @transcend-io/airgap.js-types@14.2.43
  - @transcend-io/custom-function-types@0.2.0

## 10.29.3

### Patch Changes

- Updated dependencies [76c05da]
  - @transcend-io/privacy-types@5.27.0
  - @transcend-io/airgap.js-types@14.2.42
  - @transcend-io/custom-function-types@0.2.0
  - @transcend-io/sdk@2.1.9

## 10.29.2

### Patch Changes

- c4f1a55: Upgrade csv-parse to patch CVE
- Updated dependencies [c4f1a55]
  - @transcend-io/utils@0.2.2
  - @transcend-io/sdk@2.1.8

## 10.29.1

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

- Updated dependencies [c2b842a]
  - @transcend-io/sdk@2.1.7

## 10.29.0

### Minor Changes

- f74e10f: Add local Policy Engine scaffolding and validation.

  `policy init` creates a safe, publishable Rego v1 starter and can merge repository-level VS Code tooling, install a portable policy authoring skill, and generate credential-free GitHub Actions validation. The transactional setup preserves existing policy, editor, workflow, and customized skill content.

  `policy lint` now requires a manifest, OPA 1.x, and Regal, and verifies formatting, production compilation, and tests. Existing lint invocations may newly fail until these requirements are met.

- e03b2bd: Rename the `transcend.yml` `enrichers` key to `preflights`.

  The legacy `enrichers` key still parses and is marked deprecated in the JSON Schema.
  `inventory pull` writes `preflights` going forward.

### Patch Changes

- 27e7c7a: Say which Custom Function type each `custom-functions new` template produces.

  The command described its templates by the code they emit ("General or DSR starter", "Generated
  handler and fixture shape"), which does not map onto the two product concepts a caller is choosing
  between: a General function triggered by Rules Automation, and a DSR function triggered by a
  Workflow step. The interactive flow now asks for that type first, using
  `CustomFunctionType` from `@transcend-io/privacy-types` rather than a parallel local union.
  General continues immediately because it has only one template; DSR opens a second prompt for a
  data point resolver, preflight check, or both. The flag brief, command description, and README
  use the same language.

  The scaffolded DSR enricher comments and the skill's CI recipe follow the same wording, and that
  recipe now pins Deno 2.4.5 to match the version this repository validates against.

- Updated dependencies [e03b2bd]
  - @transcend-io/sdk@2.1.6

## 10.28.0

### Minor Changes

- 7384caa: Add a guided local workflow for developing Custom Functions without Transcend credentials.

  `custom-functions init` creates a project and can set up Deno, editor recommendations, an AI authoring skill, and CI checks. `custom-functions new` adds a General or DSR starter with test payloads. `custom-functions run` exercises those payloads in a credential-free local Deno simulator and shows function logs. `custom-functions check` validates the project locally with Deno before it is pushed.

  The same `transcend-custom-functions` skill can also be installed directly from the Transcend tools repository with `npx skills`.

  The guided setup previews its changes and finishes with clear next steps and a compact prompt for handing remaining implementation or CI work to an AI coding agent.

### Patch Changes

- cfc269d: Fix Custom Function export checks for Deno configurations that contain non-import-map settings.
- 7630f48: Widen undici range for security patches
- Updated dependencies [7384caa]
  - @transcend-io/custom-function-types@0.2.0

## 10.27.5

### Patch Changes

- 46488a6: Route CLI runtime I/O through Stricli's isolated command context and centralize pooling UI
  wiring so embedded and test invocations can provide their own process streams, filesystem, and
  logger.
- 118c5b6: Move CSV and YAML filesystem access to Stricli command boundaries while preserving reusable,
  pure parsing, serialization, and file-selection helpers.
- c5fb568: Move consent CSV parsing and row mapping into pure functions while routing command filesystem,
  logging, network, and exit behavior through the isolated CLI context.
- Updated dependencies [7e7d797]
  - @transcend-io/sdk@2.1.5

## 10.27.4

### Patch Changes

- Updated dependencies [a19b07e]
  - @transcend-io/privacy-types@5.26.0
  - @transcend-io/airgap.js-types@14.2.41
  - @transcend-io/sdk@2.1.4

## 10.27.3

### Patch Changes

- ff0204c: Add `ConsentSite` to `AttributeSupportedResourceType` for Consent Manager domain custom fields. Regenerate CLI transcend.yml JSON schemas to match.
- Updated dependencies [ff0204c]
  - @transcend-io/privacy-types@5.25.0
  - @transcend-io/airgap.js-types@14.2.40
  - @transcend-io/sdk@2.1.3

## 10.27.2

### Patch Changes

- 7d1d57c: Add `ViewUsage` (`viewUsage`) to the AD scope catalog, titled "View Usage". Grants view access to organization usage metrics in the Administration Usage dashboard.
- Updated dependencies [7d1d57c]
  - @transcend-io/privacy-types@5.24.0
  - @transcend-io/airgap.js-types@14.2.39
  - @transcend-io/sdk@2.1.2

## 10.27.1

### Patch Changes

- Updated dependencies [ea1ab3c]
  - @transcend-io/privacy-types@5.23.0
  - @transcend-io/airgap.js-types@14.2.38
  - @transcend-io/sdk@2.1.1

## 10.27.0

### Minor Changes

- a5e8334: `transcend inventory pull` now writes per-workflow deletion dependencies into `transcend.yml`. Global-only configs stay as a list of titles; once any override exists, the whole field is written as objects. Overrides on workflows without an internal name are skipped with a warning, since `transcend.yml` references workflows by internal name.

  `DataSiloEnriched` gains `dependedOnDataSilosPerWorkflow`.

### Patch Changes

- 6c6ea93: Add `Signals` (`'signals'`) to `ConsentPrecedenceOption` and deprecate `Signal` (`'signal'`) in favor of the plural value. Regenerate CLI transcend.yml JSON schemas to include the new enum value.
- 48a41a5: Bump `fast-csv` from `^4.3.6` to `^5.0.0`.
- 6e5c4cf: Bump `undici` from `6.27.0` to `6.28.0` to address CVE-2026-15157 (CRLF injection via blob-like body `type`, GHSA-m8rv-5g2x-5cg5), CVE-2026-16728 (downstream response desynchronization via retry interceptor, GHSA-8xcm-r25x-g524), and CVE-2026-16729 (cookie attribute injection via `setCookie`, GHSA-v3r7-h72x-cjcm).
- Updated dependencies [6c6ea93]
- Updated dependencies [48a41a5]
- Updated dependencies [1f72e6a]
- Updated dependencies [6a09b61]
- Updated dependencies [a5e8334]
  - @transcend-io/privacy-types@5.22.0
  - @transcend-io/utils@0.2.1
  - @transcend-io/sdk@2.1.0
  - @transcend-io/airgap.js-types@14.2.37

## 10.26.1

### Patch Changes

- 9637490: Add dedicated Custom Function scopes to the AD scope catalog: `ViewCustomFunction` and `ManageCustomFunction` (wire values `viewCustomFunction` / `manageCustomFunction`), titled "View Custom Functions" / "Manage Custom Functions". These let Custom Function access be granted independently of the broader Data Map scopes (LINK-7162). Endpoint mapping onto the new scopes lands in a follow-up (LINK-7163).
- Updated dependencies [9637490]
  - @transcend-io/privacy-types@5.20.0
  - @transcend-io/airgap.js-types@14.2.36
  - @transcend-io/sdk@2.0.1

## 10.26.0

### Minor Changes

- 2f5271e: Add `transcend custom-functions push` (manifest-driven create/update of custom function code revisions with change detection, draft + promote, and dry-run support) and `transcend custom-functions list`, designed to run from client CI. Code is signed against the Sombra customer ingress (pass `--sombraAuth` when self-hosting Sombra). Manifest entries can pin a custom function `id` (required when names are not unique), and `push --updateManifest` writes assigned IDs back into the manifest while preserving comments and `<<parameters.x>>` placeholders.

  Manifest entries can also define `test-payloads` — a list of JSON payload files, each with an optional `payload-type` so DSR functions cover both their default (`DATA_POINT`) and enricher (`REQUEST_ENRICHER`) exports on every push (`test-payload` remains as single-payload shorthand). The freshly signed code is test-run with every payload via the `runCustomFunction` mutation before pushing; all must pass or the function is rejected with each failing payload's reason and execution logs (exit code 1). A warning is printed when a DSR entry only covers one export. Use `--skipTests` to bypass testing.

  New DSR functions no longer require a `data-silo-id`: the DSR integration (a `customFunction`-catalog data silo) is created automatically before the test run, the function is created and linked on a passing test (the silo is rolled back on failure), and `--updateManifest` writes both the function `id` and the `data-silo-id` back into the manifest. DSR test payloads get `extras.dataSilo` injected from the resolved silo automatically.

  Metadata-only changes (description, or name for id-pinned entries) are updated in place without signing, testing, or pushing a new code revision, reported as "metadata-only" in the sync summary. The skip message now points at `--force` for env value-only rotations, which cannot be diffed.

- 43d6ffe: Support per-workflow deletion dependencies in `transcend.yml`. Use a list of titles for the global configuration only, or a list of objects when any per-workflow override is present (`{ titles }` for global, `{ workflow, titles }` or `{ workflow, reset-to-global: true }` for overrides). Mixing titles and objects in the same list is not allowed.

  `syncDataSiloDependencies` now takes `[dataSiloId, DependedOnDataSiloInput[]][]` instead of `[dataSiloId, string[]][]` and pushes through `dependedOnDataSilos` rather than the deprecated `dependedOnDataSiloTitles`.

### Patch Changes

- Updated dependencies [98eeb1d]
- Updated dependencies [43d6ffe]
  - @transcend-io/sdk@2.0.0
  - @transcend-io/privacy-types@5.19.0
  - @transcend-io/airgap.js-types@14.2.35

## 10.25.5

### Patch Changes

- Updated dependencies [c198439]
- Updated dependencies [60f2200]
  - @transcend-io/privacy-types@5.18.0
  - @transcend-io/airgap.js-types@14.2.34
  - @transcend-io/sdk@1.9.5

## 10.25.4

### Patch Changes

- Updated dependencies [2bc0cb2]
  - @transcend-io/privacy-types@5.17.0
  - @transcend-io/airgap.js-types@14.2.33
  - @transcend-io/sdk@1.9.4

## 10.25.3

### Patch Changes

- Updated dependencies [3aab830]
  - @transcend-io/privacy-types@5.16.0
  - @transcend-io/airgap.js-types@14.2.32
  - @transcend-io/sdk@1.9.3

## 10.25.2

### Patch Changes

- Updated dependencies [2cc726f]
  - @transcend-io/privacy-types@5.15.0
  - @transcend-io/airgap.js-types@14.2.31
  - @transcend-io/sdk@1.9.2

## 10.25.1

### Patch Changes

- 8deab38: Remove `PromptGroup` and `PromptRun` from `AttributeSupportedResourceType`. Attributes remain supported on `Prompt`. Regenerate CLI transcend.yml JSON schemas to match.
- Updated dependencies [8deab38]
  - @transcend-io/privacy-types@5.14.0
  - @transcend-io/airgap.js-types@14.2.30
  - @transcend-io/sdk@1.9.1

## 10.25.0

### Minor Changes

- 6bbe7d9: Remove contract scanning references, drop prompts/prompt partials/prompt groups from inventory push/pull, and delete the SDK sync/fetch helpers that only supported that flow.

### Patch Changes

- Updated dependencies [6bbe7d9]
  - @transcend-io/privacy-types@5.13.0
  - @transcend-io/sdk@1.9.0
  - @transcend-io/airgap.js-types@14.2.29

## 10.24.1

### Patch Changes

- Updated dependencies [188ba6f]
  - @transcend-io/privacy-types@5.12.0
  - @transcend-io/airgap.js-types@14.2.28
  - @transcend-io/sdk@1.8.1

## 10.24.0

### Minor Changes

- 29e9d5f: Remove Pathfinder from the tools repo and drop CLI prompt-manager integration: remove `PromptRunProductArea.Pathfinder`, Pathfinder scopes and product, pathfinder.yml schema generation, `TranscendPromptManager`, `reportPromptRun`, and related CLI/SDK types.

### Patch Changes

- Updated dependencies [29e9d5f]
  - @transcend-io/privacy-types@5.11.0
  - @transcend-io/sdk@1.8.0
  - @transcend-io/airgap.js-types@14.2.27

## 10.23.8

### Patch Changes

- Updated dependencies [e68d245]
  - @transcend-io/privacy-types@5.10.2
  - @transcend-io/airgap.js-types@14.2.26
  - @transcend-io/sdk@1.7.7

## 10.23.7

### Patch Changes

- Updated dependencies [841f1a9]
  - @transcend-io/privacy-types@5.10.1
  - @transcend-io/airgap.js-types@14.2.25
  - @transcend-io/sdk@1.7.6

## 10.23.6

### Patch Changes

- Updated dependencies [da3e443]
  - @transcend-io/privacy-types@5.10.0
  - @transcend-io/airgap.js-types@14.2.24
  - @transcend-io/sdk@1.7.5

## 10.23.5

### Patch Changes

- Updated dependencies [8bfe3cc]
  - @transcend-io/privacy-types@5.9.1
  - @transcend-io/airgap.js-types@14.2.23
  - @transcend-io/sdk@1.7.4

## 10.23.4

### Patch Changes

- Updated dependencies [be15c28]
  - @transcend-io/privacy-types@5.9.0
  - @transcend-io/airgap.js-types@14.2.22
  - @transcend-io/sdk@1.7.3

## 10.23.3

### Patch Changes

- Updated dependencies [ac7537b]
  - @transcend-io/privacy-types@5.8.5
  - @transcend-io/airgap.js-types@14.2.21
  - @transcend-io/sdk@1.7.2

## 10.23.2

### Patch Changes

- Updated dependencies [54f4aff]
  - @transcend-io/privacy-types@5.8.4
  - @transcend-io/airgap.js-types@14.2.20
  - @transcend-io/sdk@1.7.1

## 10.23.1

### Patch Changes

- 7ae638c: Include `ViewApiKeys` in the required scopes for data-silos inventory push/pull so API key titles on data silos can be resolved without a separate api-keys resource.
- 01d2625: `transcend policy *` commands now show actionable error messages for common Policy Engine API failures (invalid API key, missing bundles, upload limits, rate limits) instead of raw HTTP stack traces. Pass `--debug` to include underlying technical details when troubleshooting.
- e5688b5: Policy Engine bug-bash fixes for `transcend policy`:
  - `--limit`/`--offset` on `policy bundles` and `--limit` on `policy versions` now reject fractional values and enforce the server-side cap of 100 client-side, instead of failing with an opaque API 400.
  - `policy versions` distinguishes an empty page past the `--after` cursor ("No more versions … end of results") from a bundle with no versions.
  - `policy publish` validates `manifest.json` shape (non-empty `roots` array) and that every Rego package is covered by a declared root, surfacing a clear error at upload time instead of a decide-time fail-closed.
  - `policy publish` size-limit errors now report human-readable sizes (KiB/MiB) with the bundle's actual size and the limit.
  - `--transcend-url` ending in `/v1` is rejected with a clear hint (the CLI appends `/v1` itself), avoiding an opaque `/v1/v1` 400.
  - `policy activate` surfaces a clear "version is already the active version" message on 409.

## 10.23.0

### Minor Changes

- 55358da: Support `supportsAuthorizedAgent` on `data-subjects` in transcend.yml — the field can now be pushed via `updateSubject` and pulled from `internalSubjects`. Pushing `supportsAuthorizedAgent` requires the Authorized Agents feature to be enabled for the organization; the sync error message now calls this out explicitly.

### Patch Changes

- 259151f: Allow null consent UI variant description/userFlow/themeSlug on inventory pull so unset backend fields no longer fail the transcend.yml codec.
- Updated dependencies [259151f]
- Updated dependencies [55358da]
  - @transcend-io/privacy-types@5.8.2
  - @transcend-io/sdk@1.7.0
  - @transcend-io/airgap.js-types@14.2.19

## 10.22.1

### Patch Changes

- Updated dependencies [ccb3c45]
  - @transcend-io/privacy-types@5.8.1
  - @transcend-io/airgap.js-types@14.2.18
  - @transcend-io/sdk@1.6.1

## 10.22.0

### Minor Changes

- 941113c: Add preference-workflow-configs pull/push (Workflows → Preference Workflows), including Workflows V2 via workflow-title and legacy action-type / data-silo-titles mode.

### Patch Changes

- b1750a6: Set PolicyType on policy create in updatePolicies (infer from title or use optional yml type). Pull/push round-trips type on policies.
- Updated dependencies [b1750a6]
- Updated dependencies [941113c]
  - @transcend-io/privacy-types@5.8.0
  - @transcend-io/sdk@1.6.0
  - @transcend-io/airgap.js-types@14.2.17

## 10.21.0

### Minor Changes

- 97db927: Add optional `sombra-id` on data silos in `transcend.yml` so inventory pull/push can sync the GraphQL `DataSilo.sombraId` association for multi-Sombra organizations.
- 2355c9e: Add privacy-center sync/pull for displayed-child-organization-uris, workflows-custom-fields-required, footer-layout, footer-links, home, and expandSideMenuByDefault. Honor publishToPrivacyCenter via skipPublish on updatePrivacyCenter. Regenerate transcend.yml JSON schema.

### Patch Changes

- Updated dependencies [97db927]
- Updated dependencies [2355c9e]
  - @transcend-io/sdk@1.5.0
  - @transcend-io/privacy-types@5.7.0
  - @transcend-io/airgap.js-types@14.2.16

## 10.20.0

### Minor Changes

- 55cdab4: Add `transcend policy download` subcommand

  `transcend policy download --bundle-name <name> [--version <label>]` downloads a
  compiled policy bundle tarball (`.tar.gz`) for local inspection, diffing, or
  offline `opa eval` / `opa test`. When `--version` is omitted, downloads the
  bundle's currently active version (errors if none is active).

## 10.19.0

### Minor Changes

- 89f4fe5: Add workflow-configs pull and push support for DSR workflow settings. Sync matches by required, unique `internal-name` and creates missing DSR workflows (then updates remaining fields). `action-type` is required; note that changing a workflow's action type creates a new workflow version server-side. Supports title, subtitle, description, data subject, visibility, region collection, region list, per-region expiry times (requires a `default` entry with all values > 0), and attribute keys. Pull is filtered to DSR workflows (preference-management workflows are excluded).

### Patch Changes

- Updated dependencies [89f4fe5]
  - @transcend-io/sdk@1.4.0
  - @transcend-io/privacy-types@5.6.0
  - @transcend-io/airgap.js-types@14.2.15

## 10.18.1

### Patch Changes

- Updated dependencies [b0c9656]
  - @transcend-io/privacy-types@5.5.0
  - @transcend-io/airgap.js-types@14.2.14
  - @transcend-io/sdk@1.3.1

## 10.18.0

### Minor Changes

- 4fc9b4b: Rename `transcend policy list` to `transcend policy bundles`

  Aligns bundle listing with `transcend policy versions` naming.

  Confirm before creating a new bundle on `transcend policy publish`

  When `--bundle-name` does not match an existing bundle, the CLI prompts before
  creating one. Pass `--yes` to skip the prompt in CI/non-interactive runs.

  Simplify `transcend policy activate` to bundle name only

  Activation accepts only `--bundle-name` and optional `--version`; the
  `--policy-bundle-id` flag has been removed.

## 10.17.1

### Patch Changes

- 6153e51: Update stale Admin Dashboard links and labels in CLI documentation. Correct assessment template and API keys labels in docgen sources, and point connected-services references to infrastructure/integrations.

## 10.17.0

### Minor Changes

- 9ebf2c3: Add full pull and push support for consent purposes, preference option values, and preference topics. Purposes and their nested preference-topics can now be pushed (create/update), preference-options are a top-level catalog, and nested topic pull includes slug and color.

  Fix push-path bugs: option-value updates now send only `{ id, title }` (not both id and slug), topic updates omit immutable fields (slug, type, purposeId), BOOLEAN topics reject non-empty options and never send `preferenceOptionValueIds`, and CLI-side slug validation enforces `/^[A-Za-z]+$/`.

  Built-in purpose updates omit `configurable` and `show-in-consent-manager` (backend restriction). Unchanged resources are skipped on idempotent push.

- 6143556: Return structured SyncResult from syncConfigurationToTranscend and add createCollectingLogger for MCP debug responses.
- 6143556: Return structured SyncResult from syncConfigurationToTranscend with injectable logger support for MCP debug responses.

### Patch Changes

- Updated dependencies [9ebf2c3]
- Updated dependencies [6143556]
- Updated dependencies [6143556]
  - @transcend-io/sdk@1.3.0
  - @transcend-io/utils@0.2.0

## 10.16.0

### Minor Changes

- 321c04a: Add `transcend policy deactivate` subcommand

  `transcend policy deactivate --bundle-name <name>` takes a policy bundle's
  currently active version offline, completing the publish/activate/list/versions/deactivate
  lifecycle tooling.

  Use kebab-case flags for `transcend policy *` commands

  Policy CLI flags are now kebab-case (e.g. `--bundle-name`, `--transcend-url`,
  `--policy-bundle-id`, `--dry-run`) instead of camelCase. Single-word flags
  (`--auth`, `--json`, `--version`, `--dir`, `--limit`, `--offset`, `--after`,
  `--description`) are unchanged.

## 10.15.0

### Minor Changes

- 9dcc811: Add `--restartIdentifierStrategy` flag to `transcend request restart` for controlling how request identifiers are handled when restarting DSRs (WAL-10201).

### Patch Changes

- 96ee80f: Sanitize colons out of auto-generated request receipt filenames so the bulk request `restart` and `upload` commands work on native Windows. `new Date().toISOString()` embeds colons (e.g. `04:33:12`), which are illegal characters in Windows filenames and caused the first receipt `writeFileSync` to fail with `ENOENT`.

## 10.14.0

### Minor Changes

- 89d9e12: Default `--auth` to the `TRANSCEND_API_KEY` environment variable

  All API-authenticated CLI commands (including every `transcend policy *`
  command that calls the Transcend API) now fall back to the
  `TRANSCEND_API_KEY` environment variable when `--auth` is not passed. Export
  it once in your shell and omit `--auth` on every subsequent invocation:

  ```sh
  export TRANSCEND_API_KEY=...
  transcend policy list
  transcend policy publish --dir=./policies --bundleName=main
  ```

  When `TRANSCEND_API_KEY` is unset, `--auth` remains required, preserving
  existing behavior. This mirrors the existing `TRANSCEND_API_URL` convention
  already used for `--transcendUrl`.

  Use version labels for `transcend policy activate`

  `transcend policy activate` now accepts an optional `--version` flag with the
  caller-supplied version label instead of a version UUID. When `--version` is
  omitted, the command activates the latest uploaded version by `createdAt`.
  After `transcend policy publish`, the printed activation hint uses the version
  label rather than an internal ID.

## 10.13.0

### Minor Changes

- 46c939b: Validate policy bundles compile with `opa build` before `transcend policy publish`

  `transcend policy publish` now runs `opa build` against the policy directory
  before packaging the upload tarball, so compile failures (syntax errors,
  missing imports, undefined references, etc.) surface client-side with a clear
  non-zero exit instead of after upload.

  The upload payload is unchanged: the CLI still packages `manifest.json` plus
  publishable `.rego` files (excluding `*_test.rego`) into the gzip tarball the
  Policy Engine API expects. The `opa build` output is discarded — it is a
  pre-publish compilation gate only, run in addition to the existing
  `opa check --strict --v0-compatible` lint.

## 10.12.3

### Patch Changes

- Updated dependencies [b12d8c6]
  - @transcend-io/privacy-types@5.4.0
  - @transcend-io/airgap.js-types@14.2.13
  - @transcend-io/sdk@1.2.11

## 10.12.2

### Patch Changes

- 07f1081: Fix `transcend policy publish` to upload a Policy Engine-compatible tarball (`manifest.json` plus `.rego` files) instead of `opa build` output, validate Rego with `opa check --v0-compatible`, and surface API error messages on upload failure.

## 10.12.1

### Patch Changes

- 89a23df: Fix `transcend policy lint` formatting detection and add an interactive prompt to format unformatted Rego files in place.
- 6a48672: Move the `graphql` dependency to the workspace catalog so every package in
  the monorepo (including the new MCP codegen consumers) resolves it to a
  single, hermetic version. No runtime behavior change.
- Updated dependencies [6a48672]
  - @transcend-io/sdk@1.2.10

## 10.12.0

### Minor Changes

- c2ed85f: Add `transcend policy versions` subcommand for listing uploaded policy bundle versions.

## 10.11.0

### Minor Changes

- 40b201e: Add `transcend policy list` subcommand for listing policy bundles.

## 10.10.0

### Minor Changes

- 1bc461f: Add `transcend policy activate` subcommand for activating uploaded policy bundle versions.

## 10.9.0

### Minor Changes

- 47219d3: Add `transcend policy publish` subcommand for uploading OPA policy bundles.

## 10.8.0

### Minor Changes

- 34eb0a1: Add `transcend policy eval` subcommand for local OPA policy debugging.

## 10.7.0

### Minor Changes

- ad0a15c: Add `transcend policy test` subcommand for local OPA policy testing.

## 10.6.0

### Minor Changes

- fa2fc88: Add `transcend policy lint` subcommand for local OPA policy validation.

## 10.5.11

### Patch Changes

- 45f7c5a: Add shared Policy Engine CLI helpers for OPA checks, REST client setup, bundle upload utilities, and table rendering.

## 10.5.10

### Patch Changes

- Updated dependencies [0da7015]
  - @transcend-io/privacy-types@5.3.2
  - @transcend-io/airgap.js-types@14.2.12
  - @transcend-io/sdk@1.2.9

## 10.5.9

### Patch Changes

- Updated dependencies [0ae4785]
  - @transcend-io/privacy-types@5.3.1
  - @transcend-io/airgap.js-types@14.2.11
  - @transcend-io/sdk@1.2.8

## 10.5.8

### Patch Changes

- Updated dependencies [6d56588]
  - @transcend-io/privacy-types@5.3.0
  - @transcend-io/airgap.js-types@14.2.10
  - @transcend-io/sdk@1.2.7

## 10.5.7

### Patch Changes

- 4ba5bfb: add consent variants and themes to inventory push/pull
- Updated dependencies [4ba5bfb]
  - @transcend-io/privacy-types@5.2.5
  - @transcend-io/sdk@1.2.6
  - @transcend-io/airgap.js-types@14.2.9

## 10.5.5

### Patch Changes

- 32affea: Update undici

## 10.5.4

### Patch Changes

- Updated dependencies [0e20155]
  - @transcend-io/privacy-types@5.2.4
  - @transcend-io/airgap.js-types@14.2.8
  - @transcend-io/sdk@1.2.5

## 10.5.3

### Patch Changes

- Updated dependencies [9b1c5f3]
  - @transcend-io/internationalization@4.1.1
  - @transcend-io/airgap.js-types@14.2.7
  - @transcend-io/privacy-types@5.2.3
  - @transcend-io/sdk@1.2.4

## 10.5.2

### Patch Changes

- c14ba60: Add consent analytics MCP tools (`consent_get_aggregate_analytics`, `consent_get_timeseries_analytics`, `consent_get_analytics_data`) backed by new SDK airgap bundle analytics fetchers and consent analytics enums in privacy-types. Rename `consent_get_triage_stats` to `consent_get_inventory_stats` to clarify it returns inventory counts, not site analytics.
- Updated dependencies [c14ba60]
  - @transcend-io/privacy-types@5.2.2
  - @transcend-io/sdk@1.2.3
  - @transcend-io/airgap.js-types@14.2.6

## 10.5.1

### Patch Changes

- 93fd511: Extract the shared `splitDateRange` helper used by the request export and pull commands into a single module, removing the duplicated copies.
- 3741ca3: Add `Footer` (`footer`) and `FooterLink` (`footerLink`) to the `CustomizableComponent` enum for Privacy Center footer CSS overrides. Regenerate the CLI `transcend.yml` JSON schema so the new components are reflected.
- Updated dependencies [3741ca3]
  - @transcend-io/privacy-types@5.2.1
  - @transcend-io/airgap.js-types@14.2.5
  - @transcend-io/sdk@1.2.2

## 10.5.0

### Minor Changes

- 5538d24: Add Policy Engine (Seneca) control-plane scopes to the AD scope catalog: `ViewPolicyEngineBundles`, `ManagePolicyEngineBundles`, and `ActivatePolicyEngineBundles` (wire values `viewPolicyEngineBundles` / `managePolicyEngineBundles` / `activatePolicyEngineBundles`), titled "View Policy" / "Manage Policy" / "Activate Policy". These authorize the new `/api/v1/policy-engine/*` REST endpoints on the monolith. Also adds a new `TranscendProduct.PolicyEngine` enum value.

  To disambiguate from the new Policy Engine scopes, the two existing Privacy Center scopes are retitled: `ViewPolicies` "View Policies" → "View Privacy Center Policies", and `ManagePolicies` "Manage Policies" → "Manage Privacy Center Policies". Their enum names and wire values (`viewPolicies` / `managePolicies`) are unchanged, so stored API-key scopes and authorization are unaffected.

  Note: the `transcend admin generate-api-keys --scopes` CLI flag accepts scope **titles**, so the accepted values for the two retitled scopes change accordingly ("View Policies" → "View Privacy Center Policies", "Manage Policies" → "Manage Privacy Center Policies"). Automation passing the old titles must be updated.

### Patch Changes

- Updated dependencies [bf944ab]
- Updated dependencies [5538d24]
  - @transcend-io/privacy-types@5.2.0
  - @transcend-io/airgap.js-types@14.2.4
  - @transcend-io/sdk@1.2.1

## 10.4.0

### Minor Changes

- 14459f8: Add optional `parent-team-name` to team config. During sync, resolve the name to a parent organization team ID via `parentOrganizationTeams` and pass it to `createTeam`/`updateTeam`. During pull, emit `parent-team-name` from each team's linked `parentTeam`.
- ad6655d: Document the optional `partition` object on cron pending-requests responses and include `partitionId`, `partitionName`, and `partitionKey` columns in `transcend request cron pull-identifiers` CSV output when a DSR is scoped to a consent partition.

### Patch Changes

- Updated dependencies [14459f8]
  - @transcend-io/sdk@1.2.0

## 10.3.8

### Patch Changes

- 47bf9a4: Fixed jwt import syntax

## 10.3.7

### Patch Changes

- b90b468: Add `RulesAutomationRuleTerminalFailure` and `RulesAutomationRuleTerminalFailureAssigned` values to the `ActionItemCode` enum so that Rules Automation rule owners can be notified when a rule hits a terminal execution failure. Regenerate the CLI `transcend.yml` JSON schema so the new codes are reflected.
- Updated dependencies [b90b468]
  - @transcend-io/privacy-types@5.1.8
  - @transcend-io/airgap.js-types@14.2.3
  - @transcend-io/sdk@1.1.11

## 10.3.6

### Patch Changes

- 9d180f4: Update `got` dependency from v11 to v15.

  Note: per [got v15 release notes](https://github.com/sindresorhus/got/releases/tag/v15.0.0),
  `responseType: 'buffer'` (and `.buffer()`) now resolve to `Uint8Array` instead
  of `Buffer`. The `onFileDownloaded` callback in `streamPrivacyRequestFiles`
  has been retyped accordingly. `Buffer` is still a `Uint8Array` subclass, so
  existing usages that just write the value to disk continue to work without
  changes.

- Updated dependencies [b18f2e8]
- Updated dependencies [9d180f4]
  - @transcend-io/privacy-types@5.1.7
  - @transcend-io/sdk@1.1.10
  - @transcend-io/airgap.js-types@14.2.2

## 10.3.5

### Patch Changes

- Updated dependencies [c8e24e5]
  - @transcend-io/airgap.js-types@14.2.1
  - @transcend-io/sdk@1.1.9

## 10.3.4

### Patch Changes

- Updated dependencies [0252b43]
  - @transcend-io/airgap.js-types@14.2.0
  - @transcend-io/sdk@1.1.8

## 10.3.3

### Patch Changes

- Updated dependencies [093bbf7]
- Updated dependencies [32a8bdb]
- Updated dependencies [841a442]
  - @transcend-io/airgap.js-types@14.1.2
  - @transcend-io/sdk@1.1.7

## 10.3.2

### Patch Changes

- Updated dependencies [bf7e43d]
  - @transcend-io/privacy-types@5.1.6
  - @transcend-io/airgap.js-types@14.1.1
  - @transcend-io/sdk@1.1.6

## 10.3.1

### Patch Changes

- Updated dependencies [a35dc8b]
  - @transcend-io/airgap.js-types@14.1.0
  - @transcend-io/sdk@1.1.5

## 10.3.0

### Minor Changes

- 1fdd3b5: Added support for RTL languages
- 1ed0ef6: Added deprecated language/locale codes (no, iw, no-NO, iw-IL) for DSR Submission API backward compatibility

### Patch Changes

- Updated dependencies [1fdd3b5]
- Updated dependencies [1fdd3b5]
- Updated dependencies [1ed0ef6]
  - @transcend-io/internationalization@4.1.0
  - @transcend-io/airgap.js-types@14.0.1
  - @transcend-io/privacy-types@5.1.5
  - @transcend-io/sdk@1.1.4

## 10.2.7

### Patch Changes

- 270f4f2: While this is not intended as a functional change, we’ve migrated GitHub repositories and build tooling
- Updated dependencies [270f4f2]
- Updated dependencies [270f4f2]
  - @transcend-io/airgap.js-types@14.0.0
  - @transcend-io/sdk@1.1.3

## 10.2.6

### Patch Changes

- aadcc1f: Bump `undici` from `^5.22.1` to `^6.24.0` to clear CVE-2026-1525 (HTTP request/response smuggling, GHSA-2mjp-6q6p-2qxm) and CVE-2026-1527 (CRLF injection via `upgrade` option, GHSA-4992-7rv2-5pvq). The `ProxyAgent` and `setGlobalDispatcher` API used in `src/logger.ts` is unchanged across the major bump.
- Updated dependencies [041d5f9]
  - @transcend-io/privacy-types@5.1.4
  - @transcend-io/sdk@1.1.2

## 10.2.5

### Patch Changes

- Updated dependencies [d5d6170]
  - @transcend-io/sdk@1.1.1

## 10.2.4

### Patch Changes

- 18b4321: Retry transient gateway errors on Sombra REST reads so large `transcend request export` and `transcend cron pull-identifiers` runs ride through occasional 502 / 503 / 504 / 429 / network resets from the reverse tunnel instead of aborting a chunk.
  - Add a generalised `withTransientRetry` (and `isTransientError`) helper in `@transcend-io/sdk` under `api/`. Exponential backoff with jitter, retries on known-transient message substrings (`ECONNRESET`, `ETIMEDOUT`, `bad gateway`, `gateway timeout`, etc.) _and_ known-transient HTTP status codes (408, 425, 429, 500, 502, 503, 504) so `got` HTTPErrors are caught even when their message is generic.
  - `fetchAllRequestIdentifiers` (used by `transcend request export`) now wraps `POST /v1/request-identifiers` in `withTransientRetry` with `maxAttempts: 6` and `baseDelayMs: 500`. Fixes WAL-9783.
  - `pullCronPageOfIdentifiers` (used by `transcend cron pull-identifiers`) applies the same retry wrapper around its Sombra `GET` for the same reason.
  - **Breaking:** the preference-scoped aliases `withPreferenceRetry` and `RETRY_PREFERENCE_MSGS` are removed. Callers should import `withTransientRetry` / `RETRY_TRANSIENT_MSGS` from `@transcend-io/sdk` directly (the underlying implementation is unchanged).
  - `extractErrorMessage` now summarises HTML gateway bodies (`<html>...502 Bad Gateway...</html>`) as `HTTP 502 Bad Gateway` when a status code is available, and caps raw non-JSON bodies at ~200 characters so failures surface cleanly in CLI output instead of dumping the whole HTML page.

- Updated dependencies [18b4321]
  - @transcend-io/sdk@1.1.0
  - @transcend-io/utils@0.1.3

## 10.2.3

### Patch Changes

- f0e7400: Add `DOES_NOT_CONTAIN` attribute to `ComparisonOperator` for assessment rules, and regenerate `transcend.yml` JSON schema.
- Updated dependencies [f0e7400]
  - @transcend-io/privacy-types@5.1.3
  - @transcend-io/sdk@1.0.3

## 10.2.2

### Patch Changes

- Updated dependencies [f252484]
  - @transcend-io/internationalization@4.0.1
  - @transcend-io/type-utils@3.0.1
  - @transcend-io/privacy-types@5.1.2
  - @transcend-io/sdk@1.0.2
  - @transcend-io/utils@0.1.2

## 10.2.1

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
  - @transcend-io/sdk@1.0.1
  - @transcend-io/type-utils@3.0.0
  - @transcend-io/utils@0.1.1

## 10.2.0

### Minor Changes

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

### Patch Changes

- a15fed8: Bump `@transcend-io/internationalization` from ^2.3.2 to ^3.0.0.
- 6f2a059: feat(sdk): move data silo & datapoint GraphQL helpers to SDK
  - Move `fetchAllDataSilos`, `fetchAllDataPoints`, `fetchAllSubDataPoints`, `fetchEnrichedDataSilos` from CLI to SDK `data-inventory/` module
  - Move `syncDataSiloDependencies` from CLI to SDK `data-inventory/` module
  - Move data silo and datapoint GQL queries (`DATA_SILOS`, `DATA_SILO_EXPORT`, `DATA_SILOS_ENRICHED`, `CREATE_DATA_SILOS`, `UPDATE_DATA_SILOS`, `DATA_POINTS`, `DATA_POINT_COUNT`, `SUB_DATA_POINTS`, `SUB_DATA_POINTS_COUNT`, `SUB_DATA_POINTS_WITH_GUESSES`, `UPDATE_OR_CREATE_DATA_POINT`, `DATAPOINT_EXPORT`) from CLI to SDK
  - Move types (`DataSilo`, `DataSiloEnriched`, `DataSiloAttributeValue`, `SubDataPoint`, `DataPoint`, `DataPointWithSubDataPoint`) to SDK
  - Standardize all new SDK function signatures to `(client, options)` convention with optional `logger`
  - Delete `cli/src/lib/graphql/gqls/dataSilo.ts` and `cli/src/lib/graphql/gqls/dataPoint.ts`
  - CLI re-exports moved symbols from `@transcend-io/sdk` for backward compatibility

- Updated dependencies [a15fed8]
- Updated dependencies [8185679]
- Updated dependencies [d3f8140]
- Updated dependencies [29868af]
- Updated dependencies [6f2a059]
- Updated dependencies [f7a5c54]
- Updated dependencies [00b9d23]
- Updated dependencies [896364c]
  - @transcend-io/sdk@1.0.0
  - @transcend-io/privacy-types@5.1.0

## 10.1.0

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

- 6909387: Move generic pooling infrastructure from CLI to @transcend-io/utils
  - Move runPool, spawnWorkerProcess, logRotation, types, ensureLogFile, safeGetLogPathsForSlot from packages/cli to packages/utils
  - Strip colors dependency, make installInteractiveSwitcher injectable callback
  - Replace openLogWindows boolean with onLogFilesCreated callback
  - Add @transcend-io/type-utils dependency to utils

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

- 52ae399: Add --actionTypes flag to skip-request-data-silos command for filtering by request action type

### Patch Changes

- f08af44: Add `URL` and `EMAIL` variants to `AssessmentQuestionType` for assessment form questions, and regenerate `transcend.yml` JSON schema.
- 3aefc21: Extract shared utilities from CLI into @transcend-io/utils

  Move generic helpers (splitInHalf, retrySamePromise, sleepPromise, extractErrorMessage, getErrorStatus, limitRecords, RateCounter, time, chunkOneCsvFile) and a Logger interface into @transcend-io/utils for use outside the CLI. The CLI now imports these from @transcend-io/utils instead of its own lib/helpers.

- 4812938: Testing: Updated shellcheck test to use a pinned shellcheck binary
- c072e20: Minor syntax changes
- cac80a5: Add publint
- 4b2e96f: Add v10 transcend.yml schema
- Updated dependencies [f08af44]
- Updated dependencies [3aefc21]
- Updated dependencies [c072e20]
- Updated dependencies [119a47a]
- Updated dependencies [d0d35a0]
- Updated dependencies [05716b8]
- Updated dependencies [1c0534e]
- Updated dependencies [40c8524]
- Updated dependencies [2493ea0]
- Updated dependencies [b737da6]
- Updated dependencies [415887f]
- Updated dependencies [7c3bd44]
- Updated dependencies [ec80f0b]
- Updated dependencies [ceb9be8]
- Updated dependencies [c467daf]
- Updated dependencies [6909387]
- Updated dependencies [2669fef]
- Updated dependencies [b066787]
- Updated dependencies [c467daf]
- Updated dependencies [eb65725]
- Updated dependencies [01fb917]
- Updated dependencies [cac80a5]
- Updated dependencies [1d5c5b3]
- Updated dependencies [d777dd4]
- Updated dependencies [7816fc0]
  - @transcend-io/privacy-types@5.0.1
  - @transcend-io/utils@0.1.0
  - @transcend-io/sdk@0.1.0

## 10.0.1

### Patch Changes

- eb10d45: Improve CLI compatibility with the current Node type definitions.
- Updated dependencies [20d052a]
  - @transcend-io/privacy-types@5.0.0

## 10.0.0

### Major Changes

- 617c7e3: Transcend's CLI has moved GitHub repositories (from `github.com/transcend-io/cli` to `github.com/transcend-io/tools`). While this does not include any functional changes, we are releasing this under a new major version, since build and release tooling have changed.

### Patch Changes

- 12338bf: Updated GitHub action example for `transcend inventory push` on CI
- ec73feb: Minor fixes to code examples

## 9.0.0

### Major Changes

- Switched to ESM-only distribution.

## 8.1.0

### Minor Changes

- Added a new CLI command to split CSVs into multiple chunks.

```sh
transcend admin chunk-csv --directory=$DIRECTORY_WITH_RAW_FILES --outputDir=$DIRECTORY_TO_UPLOAD --chunkSizeMB=5 --concurrency=10
```

## 8.0.0

### Major Changes

- Dropped Node <22 support. Make sure you are on at least Node 22 before calling CLI commands: `node --version; nvm install 22 && nvm use 22 && nvm alias default 22`

## 7.3.0

### Minor Changes

- Added `identifiers[*].isUniqueOnPreferenceStore` to `transcend.yml` for use in the inventory push and inventory pull commands.

## 7.2.0

### Minor Changes

- Writing processing activities to Transcend is now possible.

## 7.1.0

### Minor Changes

- Pulling processing activities from Transcend is now possible.

## 7.0.3

### Patch Changes

- Resolved an issue where `transcend consent upload-preferences` was incorrectly passing `consentUrl` (with default value `consent.transcend.io`) instead of `transcendUrl` (with default value `api.transcend.io`). The argument was renamed back to `transcendUrl`, reverting the change to the argument name introduced in 7.0.0.

## 7.0.2

### Patch Changes

- Resolved an issue where an invalid reference to a GraphQL mutation caused the CLI to fail.

## 7.0.0

### Major Changes

All commands have been re-mapped to new commands under the `transcend` namespace.

| Old Command                                           | New Command                                                            |
| ----------------------------------------------------- | ---------------------------------------------------------------------- |
| `tr-build-xdi-sync-endpoint`                          | `transcend consent build-xdi-sync-endpoint`                            |
| `tr-consent-manager-service-json-to-yml`              | `transcend inventory consent-manager-service-json-to-yml`              |
| `tr-consent-managers-to-business-entities`            | `transcend inventory consent-managers-to-business-entities`            |
| `tr-cron-mark-identifiers-completed`                  | `transcend request cron mark-identifiers-completed`                    |
| `tr-cron-pull-identifiers`                            | `transcend request cron pull-identifiers`                              |
| `tr-derive-data-silos-from-data-flows`                | `transcend inventory derive-data-silos-from-data-flows`                |
| `tr-derive-data-silos-from-data-flows-cross-instance` | `transcend inventory derive-data-silos-from-data-flows-cross-instance` |
| `tr-discover-silos`                                   | `transcend inventory discover-silos`                                   |
| `tr-generate-api-keys`                                | `transcend admin generate-api-keys`                                    |
| `tr-manual-enrichment-pull-identifiers`               | `transcend request preflight pull-identifiers`                         |
| `tr-manual-enrichment-push-identifiers`               | `transcend request preflight push-identifiers`                         |
| `tr-mark-request-data-silos-completed`                | `transcend request system mark-request-data-silos-completed`           |
| `tr-pull`                                             | `transcend inventory pull`                                             |
| `tr-pull-consent-metrics`                             | `transcend consent pull-consent-metrics`                               |
| `tr-pull-consent-preferences`                         | `transcend consent pull-consent-preferences`                           |
| `tr-pull-datapoints`                                  | `transcend inventory pull-datapoints`                                  |
| `tr-pull-pull-unstructured-discovery-files`           | `transcend inventory pull-unstructured-discovery-files`                |
| `tr-push`                                             | `transcend inventory push`                                             |
| `tr-request-approve`                                  | `transcend request approve`                                            |
| `tr-request-cancel`                                   | `transcend request cancel`                                             |
| `tr-request-download-files`                           | `transcend request download-files`                                     |
| `tr-request-enricher-restart`                         | `transcend request enricher-restart`                                   |
| `tr-request-export`                                   | `transcend request export`                                             |
| `tr-request-mark-silent`                              | `transcend request mark-silent`                                        |
| `tr-request-notify-additional-time`                   | `transcend request notify-additional-time`                             |
| `tr-request-reject-unverified-identifiers`            | `transcend request reject-unverified-identifiers`                      |
| `tr-request-restart`                                  | `transcend request restart`                                            |
| `tr-request-upload`                                   | `transcend request upload`                                             |
| `tr-retry-request-data-silos`                         | `transcend request system retry-request-data-silos`                    |
| `tr-scan-packages`                                    | `transcend inventory scan-packages`                                    |
| `tr-skip-preflight-jobs`                              | `transcend request skip-preflight-jobs`                                |
| `tr-skip-request-data-silos`                          | `transcend request system skip-request-data-silos`                     |
| `tr-sync-ot`                                          | `transcend migration sync-ot`                                          |
| `tr-update-consent-manager`                           | `transcend consent update-consent-manager`                             |
| `tr-upload-consent-preferences`                       | `transcend consent upload-consent-preferences`                         |
| `tr-upload-cookies-from-csv`                          | `transcend consent upload-cookies-from-csv`                            |
| `tr-upload-data-flows-from-csv`                       | `transcend consent upload-data-flows-from-csv`                         |
| `tr-upload-preferences`                               | `transcend consent upload-preferences`                                 |

- For the `tr-upload-consent-preferences` ~~and `tr-upload-preferences`~~ commands ([the change to `tr-upload-preferences` was reverted in 7.0.3](#703)), the `transcendUrl` argument was renamed to `consentUrl`. The default value is the same, `https://consent.transcend.io` for EU hosting, and you can use `https://consent.us.transcend.io` for US hosting.

### Minor Changes

- All commands have a `--help` flag to print help information. For example:

  ```console
  $ transcend consent update-consent-manager --help

  USAGE
    transcend consent update-consent-manager (--auth value) (--bundleTypes PRODUCTION|TEST) [--deploy] [--transcendUrl value]
    transcend consent update-consent-manager --help

  This command allows for updating Consent Manager to latest version. The consent manager bundle can also be deployed using this command.

  FLAGS
       --auth           The Transcend API key. Requires scopes: "Manage Consent Manager Developer Settings"
       --bundleTypes    The bundle types to deploy. Defaults to PRODUCTION,TEST.                            [PRODUCTION|TEST, separator = ,]
      [--deploy]        When true, deploy the Consent Manager after updating the version                    [default = false]
      [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting        [default = https://api.transcend.io]
    -h  --help          Print help information and exit
  ```

- Boolean arguments no longer need to have `=true` or `=false` strings explicitly passed to them. For example, rather than pass `--deploy=true`, you can now pass `--deploy` alone. Passing `--deploy=true` or `--deploy=false` is still supported, as well as other boolean values described [here](https://github.com/bloomberg/stricli/blob/58a10349b427d9e5e7d75bf1767898d095e8544c/packages/core/src/parameter/parser/boolean.ts#L21-L26). For booleans which default to true, you can also prefix `no` to the argument name. For example, `--noDeploy` is equivalent to `--deploy=false`.
- List arguments can either be passed as a comma-separated string or as several arguments. For example, `--bundleTypes=PRODUCTION,TEST` is equivalent to `--bundleTypes PRODUCTION --bundleTypes TEST`.

## 6.0.0

### Major Changes

- Updated the shape of `transcend.yml` for `consent-manager.experiences[0].purposes[*]`.

Before:

```yml
consent-manager:
  ...
  experiences:
    - name: Unknown
      ...
      purposes:
        - name: Functional
        - name: SaleOfInfo
      optedOutPurposes:
         - name: SaleOfInfo
```

After:

```yml
consent-manager:
  ...
  experiences:
    - name: Unknown
      ...
      purposes:
        - trackingType: Functional
        - trackingType: SaleOfInfo
      optedOutPurposes:
        - trackingType: SaleOfInfo
```

- Updated the shape of `transcend.yml` so `consent-manager.partitions` moved to the top-level `partitions`.

Before:

```yml
consent-manager:
  ...
  partitions:
    - ...
```

After:

```yml
partitions: ...
```

## 5.0.0

### Major Changes

- Added support for encrypted identifiers to `tr-manual-enricher-pull-identifiers`. Because this command now uses Sombra to decrypt request identifiers, you may need to provide `--sombraAuth`. It is required when using self-hosted Sombra, but not for multi-tenant.

  ```txt
  Before:
    yarn tr-manual-enricher-pull-identifiers --auth=$TRANSCEND_API_KEY  \
      --actions=ERASURE \
      --file=/Users/michaelfarrell/Desktop/test.csv

  Now:
    yarn tr-manual-enricher-pull-identifiers --auth=$TRANSCEND_API_KEY  \
      --sombraAuth=$SOMBRA_INTERNAL_KEY \
      --actions=ERASURE \
      --file=/Users/michaelfarrell/Desktop/test.csv
  ```

- Added support for encrypted identifiers to `tr-request-export`. Because this command now uses Sombra to decrypt request identifiers, you may need to provide `--sombraAuth`. It is required when using self-hosted Sombra, but not for multi-tenant.

  ```txt
  Before:
    yarn tr-request-export --auth=$TRANSCEND_API_KEY  \
      --actions=ERASURE \
      --file=/Users/michaelfarrell/Desktop/test.csv

  Now:
    yarn tr-request-export --auth=$TRANSCEND_API_KEY  \
      --sombraAuth=$SOMBRA_INTERNAL_KEY \
      --actions=ERASURE \
      --file=/Users/michaelfarrell/Desktop/test.csv
  ```

- Added support for encrypted identifiers to `tr-request-restart`, used only when `--copyIdentifiers` is specified. Because this command now uses Sombra to decrypt request identifiers, you may need to provide `--sombraAuth`. It is required only when using `--copyIdentifiers` and self-hosted Sombra, and is otherwise not required.

  ```txt
  Before:
    yarn tr-request-restart --auth=$TRANSCEND_API_KEY \
      --statuses=COMPILING,APPROVING --actions=ERASURE --copyIdentifiers=true

  Now:
    yarn tr-request-restart --auth=$TRANSCEND_API_KEY \
      --sombraAuth=$SOMBRA_INTERNAL_KEY \
      --statuses=COMPILING,APPROVING --actions=ERASURE --copyIdentifiers=true
  ```
