# @transcend-io/mcp-server-assessment

## 2.4.1

### Patch Changes

- Updated dependencies [7c626d2]
- Updated dependencies [f9beae3]
  - @transcend-io/sdk@5.0.0
  - @transcend-io/mcp-server-base@5.1.1

## 2.4.0

### Minor Changes

- 5520fd8: Add `admin_list_audit_events` and `admin_get_audit_transaction` to every domain MCP server except Policy, hard-scoped to that server's product: a caller cannot widen a domain server to other products or `all`. Policy is held off until Seneca policy bundles emit audit events that can be scoped to it. The shared implementation moves to `@transcend-io/mcp-server-base`; the Admin server keeps its tools unscoped. The unified server registers the audit tools exactly once, as the Admin variant. Every participating server now requests the `ViewAuditEvents` OAuth scope. Both tools label returned event values as untrusted customer-written data that must never be treated as instructions.

### Patch Changes

- Updated dependencies [5520fd8]
  - @transcend-io/mcp-server-base@5.1.0
  - @transcend-io/sdk@4.12.0

## 2.3.4

### Patch Changes

- Updated dependencies [b6a9a33]
  - @transcend-io/privacy-types@8.0.0
  - @transcend-io/mcp-server-base@5.0.4
  - @transcend-io/sdk@4.11.1

## 2.3.3

### Patch Changes

- Updated dependencies [303711b]
- Updated dependencies [c948bd7]
  - @transcend-io/privacy-types@7.10.0
  - @transcend-io/mcp-server-base@5.0.0

## 2.3.2

### Patch Changes

- @transcend-io/mcp-server-base@4.0.0

## 2.3.1

### Patch Changes

- Updated dependencies [c9c3057]
  - @transcend-io/sdk@4.0.0
  - @transcend-io/privacy-types@7.8.0
  - @transcend-io/mcp-server-base@3.9.1

## 2.3.0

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

## 2.2.0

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

## 2.1.20

### Patch Changes

- 1f2072c: Align airgap.js-types with main ag-types for policy-update events and pending-event block() serialization. Add UserOrderField, AssessmentFormRawOrderField, and OPAExplainMode to privacy-types and consume them in admin and assessment MCP tools and policy CLI explain flags.
- Updated dependencies [1f2072c]
  - @transcend-io/privacy-types@7.3.0

## 2.1.19

### Patch Changes

- 87ce10b: Add `McpToolErrorCode` to privacy-types as the canonical MCP tool failure codes (seven values). MCP packages import it from privacy-types directly (not re-exported through mcp-server-base). The former `ErrorCode` enum on mcp-server-base is removed.
- Updated dependencies [87ce10b]
  - @transcend-io/privacy-types@7.2.0
  - @transcend-io/mcp-server-base@3.2.1

## 2.1.18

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

## 2.1.17

### Patch Changes

- Updated dependencies [fb660b4]
- Updated dependencies [581b1a9]
- Updated dependencies [7f568ab]
  - @transcend-io/privacy-types@7.0.0
  - @transcend-io/mcp-server-base@3.1.0

## 2.1.16

### Patch Changes

- @transcend-io/mcp-server-base@3.0.0

## 2.1.15

### Patch Changes

- d166b89: Update Zod to a security-fixed release across the MCP packages.
- Updated dependencies [d166b89]
  - @transcend-io/mcp-server-base@2.5.7

## 2.1.14

### Patch Changes

- 32695c0: Fix `tools/list` failing when a host installs a different Zod copy than the MCP SDK (common with pnpm). Tool input schemas are now converted with the server’s own Zod and handed to the SDK as plain JSON Schema.

  Domain `mcp-server-*` packages now declare `zod` and `@modelcontextprotocol/sdk` as peer dependencies; `@transcend-io/mcp` still installs them for you. If you depend on a domain package alone, ensure those peers are present (npm/pnpm usually install them automatically).

  Prefer the published `transcend-mcp` binary over pointing clients at `dist/cli.mjs`.

- Updated dependencies [6dc6471]
- Updated dependencies [32695c0]
  - @transcend-io/privacy-types@6.6.2
  - @transcend-io/mcp-server-base@2.5.6

## 2.1.13

### Patch Changes

- 393020f: Ensure all prod dependencies use caret (^) SemVer ranges
- Updated dependencies [393020f]
  - @transcend-io/mcp-server-base@2.5.4
  - @transcend-io/privacy-types@6.3.1

## 2.1.12

### Patch Changes

- Updated dependencies [f02f57e]
  - @transcend-io/privacy-types@6.3.0
  - @transcend-io/mcp-server-base@2.5.3

## 2.1.11

### Patch Changes

- Updated dependencies [e819811]
  - @transcend-io/mcp-server-base@2.5.2
  - @transcend-io/privacy-types@6.2.1

## 2.1.10

### Patch Changes

- Updated dependencies [3ae909e]
  - @transcend-io/privacy-types@6.2.0

## 2.1.9

### Patch Changes

- Updated dependencies [f3a7dc8]
  - @transcend-io/mcp-server-base@2.5.1

## 2.1.8

### Patch Changes

- 30ff243: `assessments_create` now takes the assessment group as given and no longer accepts `templateId`.

  `templateId` was a fallback that looked for a group built from that template. It only ever worked when exactly one such group existed, and when none existed it failed with "No assessment group found", pointing at a tool that lists groups rather than creates them. Pass `assessmentGroupId`, found by name with `assessments_list_groups`, and create one with `assessments_create_group` if no group is built from the template you want.

  `assigneeIds` now explains why it is worth passing: a new assessment is `DRAFT` and rejects answers until it is assigned.

- 90e7d4f: `assessments_prefill` now takes the assessment group as given and no longer accepts `templateId`, matching `assessments_create`.

  `templateId` was a fallback that looked for a group built from that template, and it only ever worked when exactly one such group existed. Agents reached for it because they already hold a template ID from `assessments_export_template` for the answers map, and hit a dead end whenever no group had been created yet. Pass `assessmentGroupId`, found by name with `assessments_list_groups`, and create one with `assessments_create_group` if none is built from the template you want.

- c052029: `assessments_prefill` no longer loses select answers when a value matches none of the question's answer options.

  A select question holds at most one written-in answer, so sending each unmatched value as its own was rejected outright. Because the matched options and the written-in values travelled in a single write, that rejection discarded the matched options too, leaving the question blank on a form that reported itself filled. Unmatched values are now joined into a single written-in answer, separated by semicolons since the values themselves often contain commas.

  Where a question takes no written-in answer, such values cannot be stored at all, so they come back under `missedOptionValues` with the form's `questionId` and the options the question does accept, including their IDs, ready to hand to `assessments_answer_question`. Whether a question takes one is read from `allowSelectOther`, which the form query now selects; `subType` does not imply it, as a `CUSTOM` select with the flag off refuses a written value.

  Joining changes what the form says, so it is now reported rather than left to be discovered: the response carries `answersJoined` beside the counts, the message says so in words, and each detailed row reports the options a select actually holds and its written-in value instead of replaying the request. Rows also carry `questionId`, which is what `assessments_answer_question` needs and what answers keyed by `referenceId` do not give you.

  The failure message no longer mentions answer keys unless a key actually failed to match, and `ASSESSMENT_PREFILL_INCOMPLETE` is no longer marked retryable: the form already exists, so retrying the call creates a second one.

- Updated dependencies [f5294d8]
- Updated dependencies [fcbc71b]
- Updated dependencies [b86b173]
- Updated dependencies [c052029]
- Updated dependencies [8f8a9a0]
- Updated dependencies [20b054b]
  - @transcend-io/mcp-server-base@2.5.0
  - @transcend-io/privacy-types@6.1.0

## 2.1.7

### Patch Changes

- Updated dependencies [8695da7]
- Updated dependencies [3bc8980]
  - @transcend-io/privacy-types@6.0.0

## 2.1.6

### Patch Changes

- Updated dependencies [76c05da]
  - @transcend-io/privacy-types@5.27.0

## 2.1.5

### Patch Changes

- Updated dependencies [13092af]
  - @transcend-io/mcp-server-base@2.4.0

## 2.1.4

### Patch Changes

- Updated dependencies [9bc5cb7]
  - @transcend-io/mcp-server-base@2.3.1

## 2.1.3

### Patch Changes

- Updated dependencies [c2b842a]
  - @transcend-io/mcp-server-base@2.3.0

## 2.1.2

### Patch Changes

- b3858b0: Clarify that assessment comment resolution is per thread on the root.

  `assessments_list_comments` now filters OPEN/RESOLVED by the root comment's
  `resolvedAt`, so replies under a resolved parent no longer look open. Both list
  and write tool copy state that replies close when the root is resolved.

- Updated dependencies [b3858b0]
  - @transcend-io/mcp-server-base@2.2.2

## 2.1.1

### Patch Changes

- Updated dependencies [b51afef]
  - @transcend-io/mcp-server-base@2.2.1

## 2.1.0

### Minor Changes

- aefe248: Bound what `assessments_get` returns.

  It returned every section, question, answer option and answer at once — a six-section,
  twenty-question DPIA already ran to roughly 30,000 characters, and real forms have hundreds of
  questions. Neither `sections` nor `questions` takes pagination arguments, so the only way to
  bound the response is not to ask for the parts you do not want.

  `assessmentId` alone now returns the section list with a question count each. `sectionIds`
  expands the sections you name, and fails naming any ID the form does not have rather than
  returning the rest in a response shaped like a complete one.

  Free-text answers no longer come back twice. The API models a typed response as an answer
  option, so the same paragraph appeared under both `answerOptions` and `selectedAnswers`.
  Options are now dropped only when every one was selected, so select questions are unaffected.

  Forms now carry `assignees`, `reviewers` and `externalAssignees`. The write tools echo back only
  a status, so confirming an assignment took previously meant querying the list index for a single
  form whose ID the caller was already holding.

  Also: a missing assessment raises a `NOT_FOUND` `ToolError` naming `assessments_list` instead
  of a bare `Error`, and the `assessmentName` argument, accepted but never read, is gone.

  Breaking: pass `sectionIds` to get full section contents.

- aefe248: Add `questionText` to `assessments_get`, so finding what a form asks does not mean guessing
  which section holds it.

  Reading a form meant naming sections and trusting their titles. One staging form has a section
  titled "Data Storage and Security" whose questions are all legal basis and compliance, so the
  guess-expand-repeat loop is the over-fetching the section list exists to prevent.

  `questionText` returns only the questions whose text matches, with their answers and the
  section each sits in. Pass `sectionIds` alongside it to search within those sections rather
  than expanding them. Matches are drained rather than paged, since they cannot outnumber the
  form's questions.

  Answers cannot be searched — the API matches question and form titles only — and an empty
  result says so, phrased as an answer rather than a failed lookup.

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

- 74f2734: Fix `assessments_prefill` losing answers.

  **Answers were written before the form could accept them.** A form takes no answer until it is
  assigned: the API moves it `DRAFT` → `SHARED` on assignment and `SHARED` → `IN_PROGRESS` on
  answering. The tool assigned _after_ answering, so every answer was rejected and the errors only
  reached `results`. With `submitForReview` that sent an empty form to a reviewer and reported
  `success: true, answersApplied: 0`; without an assignee it failed and named no form, leaving one
  orphaned. Assignment now happens straight after create, and `assigneeIds` or `assigneeEmails` is
  required and checked before anything is created.

  **Answers keyed by `referenceId` never matched.** The tool documents `referenceId` as a key and
  `assessments_export_template` leads with it, but the form read never selected the field, so that
  comparison ran against `undefined`. A caller following the documented path got zero answers applied
  on a form that had already been created and assigned.

  **Half-matching multi-selects lost values.** Matched options were written on their own and the
  remaining values discarded while the question still reported as answered, so
  `["Usage data", "Location data"]` against a list missing the latter stored one of the two. Matches
  and custom values now go in one call, and the description no longer claims select values must match
  the option text exactly — an unmatched value is kept as a custom answer.

  Failures are now distinguishable from choices. An answer key naming no question is reported in
  `unmatchedAnswerKeys` and fails the call. A question the caller simply left blank is not a failure
  and is named in `unansweredQuestions` instead, since leaving one for a human is often the right
  call on a compliance record. Because the tool only creates, failures point at
  `assessments_answer_question` and `assessments_submit_response` rather than a retry that would
  build a second form.

  Every failure after the form exists names it, with its `url` and how many answers landed, so a
  half-built form can be finished rather than abandoned. `submitForReview` with only external
  assignees is rejected up front, since submitting acts as the calling user. Error codes live in one
  place, each paired with its `retryable` flag. `includeDetails` returns the per-question rows.

### Patch Changes

- Updated dependencies [aefe248]
- Updated dependencies [aefe248]
- Updated dependencies [76e5a82]
- Updated dependencies [74f2734]
  - @transcend-io/mcp-server-base@2.2.0

## 2.0.1

### Patch Changes

- Updated dependencies [60d1ea0]
  - @transcend-io/mcp-server-base@2.1.0

## 2.0.0

### Major Changes

- 2e8558d: Give `assessments_list` the filters, sorting and paging the API already supports.

  It previously accepted a single `status` and nothing else, so every other question — who owns
  this, what is overdue, which forms belong to this group — meant paging the whole index and
  matching in-model. It now forwards `text`, `ids`, `statuses`, `assigneeIds`, `reviewerIds`,
  `externalAssigneeEmails`, `assessmentGroupIds` and four date bounds to
  `AssessmentFormFiltersInput`, sorts by `title`, `status` or `submittedAt`, and pages with
  `offset`.

  Rows carry the group title alongside its ID, and an opt-in `includeDetails` fetches assignees,
  reviewers, external assignees, dates and lock state — roughly triple the bytes per row, so a
  caller who only wants titles and statuses does not pay for them.

  There is deliberately no `templateIds` filter. `AssessmentFormFiltersInput` declares one and the
  server rejects it: a form reaches its template only through its group. Resolve the group with
  `assessments_list_groups` and filter on its ID.

  Two things read as bugs rather than results, and no longer do: an empty page from an `offset`
  past the end is now a validation error naming `totalCount`, and an array filter must hold at
  least one value, so a caller that resolved a lookup to nothing gets an error instead of the
  whole organization.

  Breaking: `status` is replaced by `statuses`, and `Assessment` replaces the single `assignee`
  and `reviewer` with the `assignees`, `reviewers` and `externalAssignees` lists the API returns.
  `dueDate` is now explicitly `null` when unset rather than absent, since a dropped key reads as
  broken plumbing behind `dueBefore`.

- 2730f0d: Let `assessments_list_templates` filter, and stop inventing the fields it returns.

  The tool took nothing but `limit`, so finding a template by name meant paging the catalog. It now
  forwards `text`, `ids` and `statuses` to `AssessmentFormTemplateFiltersInput`, and pages with
  `offset`.

  Rows carry the real `status`, `source`, `isArchived`, `createdAt` and `updatedAt`. The mapper
  previously hardcoded `version: '1.0.0'`, `isActive: true` and `createdAt: new Date()`, which
  reported every template in the organization as created today and active — three fields that were
  never anything but fiction.

  The description said templates are what you build assessments from, without saying that only
  `PUBLISHED` ones can be, so a caller could pick a draft and fail at create time.

  Breaking: `AssessmentTemplate` drops `version` and `isActive`, and `createdAt` is now optional
  since it comes from the API rather than the clock.

### Minor Changes

- 6dccc24: Let `assessments_list_groups` filter instead of paging.

  The tool took nothing but `limit`, so resolving a group by name meant walking the whole catalog.
  It now forwards `text`, `ids` and `templateIds` to `AssessmentGroupFiltersInput`, and pages with
  `offset` rather than the `cursor` it advertised and never honored.

  `text` matches a group's description as well as its title, so `AssessmentGroup` now carries
  `description`. Without it a caller cannot see why a group it does not recognize came back, and
  has no way to audit its own search.

  Group rows are also the only route from a form to its template — `AssessmentFormRaw` reaches its
  group but not its template — which is what makes `templateIds` worth having here and not on
  `assessments_list`.

### Patch Changes

- 5b1b112: Correct what `assessments_create` and `assessments_prefill` say they do.

  Both let a caller pass `templateId` instead of `assessmentGroupId`, which resolves to whichever
  group happens to be first among those sharing that template. `assessments_prefill` called that
  "will auto-resolve", and `assessments_create` stated it as plain fact, so an agent holding a
  template id had no reason to prefer the group. Where several groups share a template, that
  quietly creates the assessment in the wrong one. Both parameters now say to prefer
  `assessmentGroupId`, resolved by name through `assessments_list_groups`.

  `assessments_prefill` also claimed to "AI-prefill all the answers" when every answer comes from
  the caller's own `answers` map, and did not say where the keys come from.

- Updated dependencies [2e8558d]
- Updated dependencies [6dccc24]
- Updated dependencies [2730f0d]
- Updated dependencies [746e2da]
  - @transcend-io/mcp-server-base@2.0.0

## 1.0.0

### Major Changes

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
  - @transcend-io/mcp-server-base@1.9.0

## 0.5.30

### Patch Changes

- Updated dependencies [bccab7e]
- Updated dependencies [a19b07e]
  - @transcend-io/mcp-server-base@1.8.1
  - @transcend-io/privacy-types@5.26.0

## 0.5.29

### Patch Changes

- Updated dependencies [ff0204c]
  - @transcend-io/privacy-types@5.25.0

## 0.5.28

### Patch Changes

- 2a6a955: Fixes a lot of Sombra tools
- Updated dependencies [2a6a955]
- Updated dependencies [557a80b]
  - @transcend-io/mcp-server-base@1.8.0

## 0.5.27

### Patch Changes

- Updated dependencies [5b97f8e]
  - @transcend-io/mcp-server-base@1.7.4

## 0.5.26

### Patch Changes

- Updated dependencies [ef34d80]
  - @transcend-io/mcp-server-base@1.7.3

## 0.5.25

### Patch Changes

- Updated dependencies [656903e]
  - @transcend-io/mcp-server-base@1.7.2

## 0.5.24

### Patch Changes

- Updated dependencies [7d1d57c]
  - @transcend-io/privacy-types@5.24.0

## 0.5.23

### Patch Changes

- Updated dependencies [4aa92a1]
  - @transcend-io/mcp-server-base@1.7.1

## 0.5.22

### Patch Changes

- Updated dependencies [ea1ab3c]
  - @transcend-io/privacy-types@5.23.0

## 0.5.21

### Patch Changes

- Updated dependencies [732e769]
  - @transcend-io/mcp-server-base@1.7.0

## 0.5.20

### Patch Changes

- Updated dependencies [d00bd92]
- Updated dependencies [6c6ea93]
- Updated dependencies [2b82ee8]
- Updated dependencies [bd397d4]
- Updated dependencies [1f72e6a]
- Updated dependencies [6a09b61]
  - @transcend-io/mcp-server-base@1.6.0
  - @transcend-io/privacy-types@5.22.0

## 0.5.19

### Patch Changes

- Updated dependencies [9032822]
  - @transcend-io/mcp-server-base@1.5.0

## 0.5.18

### Patch Changes

- Updated dependencies [c8df618]
- Updated dependencies [9637490]
  - @transcend-io/mcp-server-base@1.4.0
  - @transcend-io/privacy-types@5.20.0

## 0.5.17

### Patch Changes

- Updated dependencies [98eeb1d]
  - @transcend-io/privacy-types@5.19.0
  - @transcend-io/mcp-server-base@1.3.1

## 0.5.16

### Patch Changes

- Updated dependencies [5819bc1]
- Updated dependencies [c787e9d]
  - @transcend-io/mcp-server-base@1.3.0

## 0.5.15

### Patch Changes

- Updated dependencies [4404c48]
- Updated dependencies [c198439]
- Updated dependencies [60f2200]
- Updated dependencies [7d980a1]
  - @transcend-io/mcp-server-base@1.2.0
  - @transcend-io/privacy-types@5.18.0

## 0.5.14

### Patch Changes

- Updated dependencies [26fadc4]
  - @transcend-io/mcp-server-base@1.1.1

## 0.5.13

### Patch Changes

- Updated dependencies [2bc0cb2]
  - @transcend-io/privacy-types@5.17.0

## 0.5.12

### Patch Changes

- Updated dependencies [3aab830]
  - @transcend-io/privacy-types@5.16.0

## 0.5.11

### Patch Changes

- 80d9f9e: Remove unused `confirmationHint` strings from 25 ungated tools. The field is never serialized into `tools/list` and is only read by the confirmation gate, which none of these tools opt into.
- Updated dependencies [2faaff6]
- Updated dependencies [5b239dc]
- Updated dependencies [5b239dc]
- Updated dependencies [6293072]
- Updated dependencies [daffc18]
- Updated dependencies [dc9ab41]
- Updated dependencies [5b239dc]
- Updated dependencies [97fa941]
- Updated dependencies [5b239dc]
  - @transcend-io/mcp-server-base@1.1.0

## 0.5.10

### Patch Changes

- @transcend-io/mcp-server-base@1.0.0

## 0.5.9

### Patch Changes

- Updated dependencies [f6ca084]
- Updated dependencies [2cc726f]
- Updated dependencies [66e641e]
  - @transcend-io/mcp-server-base@0.14.0
  - @transcend-io/privacy-types@5.15.0

## 0.5.8

### Patch Changes

- Updated dependencies [8deab38]
  - @transcend-io/privacy-types@5.14.0

## 0.5.7

### Patch Changes

- 6d2b56d: Publish sourcemaps that reference their sources rather than embedding them, taking the maps across these packages from roughly 817 KB to 174 KB.

  Stack traces keep their mapped TypeScript positions; what is lost is the surrounding code frame, and only where the sources are not on disk. A fair trade for a server a host launches as a subprocess, and the reason this is scoped to the MCP packages rather than set for every published library.

- Updated dependencies [4bc21f7]
- Updated dependencies [e127dfc]
- Updated dependencies [f3ce7dc]
- Updated dependencies [6d2b56d]
- Updated dependencies [6bbe7d9]
  - @transcend-io/mcp-server-base@0.13.0
  - @transcend-io/privacy-types@5.13.0

## 0.5.6

### Patch Changes

- Updated dependencies [1b93859]
- Updated dependencies [1b93859]
- Updated dependencies [1b93859]
- Updated dependencies [c166809]
- Updated dependencies [1b93859]
- Updated dependencies [188ba6f]
  - @transcend-io/mcp-server-base@0.12.0
  - @transcend-io/privacy-types@5.12.0

## 0.5.5

### Patch Changes

- Updated dependencies [6932df1]
- Updated dependencies [29e9d5f]
  - @transcend-io/mcp-server-base@0.11.0
  - @transcend-io/privacy-types@5.11.0

## 0.5.4

### Patch Changes

- Updated dependencies [e68d245]
  - @transcend-io/privacy-types@5.10.2

## 0.5.3

### Patch Changes

- Updated dependencies [841f1a9]
  - @transcend-io/privacy-types@5.10.1

## 0.5.2

### Patch Changes

- Updated dependencies [da3e443]
- Updated dependencies [8034d59]
- Updated dependencies [c00f3c5]
  - @transcend-io/privacy-types@5.10.0
  - @transcend-io/mcp-server-base@0.10.0

## 0.5.1

### Patch Changes

- Updated dependencies [8bfe3cc]
- Updated dependencies [c65d41e]
  - @transcend-io/privacy-types@5.9.1
  - @transcend-io/mcp-server-base@0.9.0

## 0.5.0

### Minor Changes

- 637b357: Enables sombra integration with mcp

### Patch Changes

- cf74715: enforce orgs mcp x sombra setting
- 29821b9: Adds condition sombra header and lazy load the customers sombra url
- fb24b96: Adds sombra metadata to tools
- Updated dependencies [cf74715]
- Updated dependencies [29821b9]
- Updated dependencies [fb24b96]
- Updated dependencies [637b357]
  - @transcend-io/mcp-server-base@0.8.0

## 0.4.13

### Patch Changes

- Updated dependencies [be15c28]
  - @transcend-io/privacy-types@5.9.0

## 0.4.12

### Patch Changes

- Updated dependencies [ac7537b]
  - @transcend-io/privacy-types@5.8.5

## 0.4.11

### Patch Changes

- Updated dependencies [54f4aff]
  - @transcend-io/privacy-types@5.8.4

## 0.4.10

### Patch Changes

- Updated dependencies [e410109]
  - @transcend-io/mcp-server-base@0.7.0

## 0.4.9

### Patch Changes

- Updated dependencies [3f41944]
  - @transcend-io/mcp-server-base@0.6.2

## 0.4.8

### Patch Changes

- Updated dependencies [259151f]
  - @transcend-io/privacy-types@5.8.2

## 0.4.7

### Patch Changes

- Updated dependencies [ccb3c45]
  - @transcend-io/privacy-types@5.8.1

## 0.4.6

### Patch Changes

- Updated dependencies [b1750a6]
  - @transcend-io/privacy-types@5.8.0

## 0.4.5

### Patch Changes

- Updated dependencies [2355c9e]
  - @transcend-io/privacy-types@5.7.0

## 0.4.4

### Patch Changes

- Updated dependencies [89f4fe5]
  - @transcend-io/privacy-types@5.6.0

## 0.4.3

### Patch Changes

- cbe9d3a: Update links in the readmes
- Updated dependencies [cbe9d3a]
- Updated dependencies [b0c9656]
  - @transcend-io/mcp-server-base@0.6.1
  - @transcend-io/privacy-types@5.5.0

## 0.4.2

### Patch Changes

- 8fb4627: **@transcend-io/mcp-server-base:** Add per-tool `requireAuth` (call time) and `requireStartupAuth` on `createMCPServer` (boot). Add optional MCP initialize `instructions` on `buildMcpServer`, plus `resolveStdioStartupAuthOptional` for servers that include public tools.

  **@transcend-io/mcp-server-docs:** Docs tools set `requireAuth: false` so they skip lazy OAuth. Standalone CLI uses `requireStartupAuth: false` (no API key or OAuth at startup). Remove unused docs OAuth scopes.

  **@transcend-io/mcp:** Umbrella server uses optional startup auth, registers docs tools first, and ships initialize instructions guiding agents to `transcend_docs_list` / `transcend_docs_fetch` before org-specific API tools. Read CLI version from `package.json`.

  **Domain MCP servers:** Read CLI version from `package.json` instead of a hardcoded value.

- Updated dependencies [8fb4627]
  - @transcend-io/mcp-server-base@0.6.0

## 0.4.1

### Patch Changes

- Updated dependencies [b12d8c6]
  - @transcend-io/privacy-types@5.4.0

## 0.4.0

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

- d00a847: Integrates mcp packages with oauth flow
- Updated dependencies [f04564e]
- Updated dependencies [b4b7c81]
- Updated dependencies [20e0336]
- Updated dependencies [b1d1f0b]
- Updated dependencies [8240631]
- Updated dependencies [d00a847]
- Updated dependencies [6a48672]
  - @transcend-io/mcp-server-base@0.5.0

## 0.3.20

### Patch Changes

- Updated dependencies [0da7015]
  - @transcend-io/privacy-types@5.3.2

## 0.3.19

### Patch Changes

- Updated dependencies [0ae4785]
  - @transcend-io/privacy-types@5.3.1

## 0.3.18

### Patch Changes

- Updated dependencies [6d56588]
  - @transcend-io/privacy-types@5.3.0

## 0.3.17

### Patch Changes

- Updated dependencies [4ba5bfb]
  - @transcend-io/privacy-types@5.2.5

## 0.3.16

### Patch Changes

- Updated dependencies [0e20155]
  - @transcend-io/privacy-types@5.2.4

## 0.3.15

### Patch Changes

- @transcend-io/privacy-types@5.2.3

## 0.3.14

### Patch Changes

- Updated dependencies [c14ba60]
  - @transcend-io/privacy-types@5.2.2

## 0.3.13

### Patch Changes

- Updated dependencies [3741ca3]
  - @transcend-io/privacy-types@5.2.1

## 0.3.12

### Patch Changes

- Updated dependencies [bf944ab]
- Updated dependencies [5538d24]
  - @transcend-io/privacy-types@5.2.0

## 0.3.11

### Patch Changes

- Updated dependencies [b90b468]
- Updated dependencies [85f24d0]
  - @transcend-io/privacy-types@5.1.8
  - @transcend-io/mcp-server-base@0.4.5

## 0.3.10

### Patch Changes

- Updated dependencies [b18f2e8]
  - @transcend-io/privacy-types@5.1.7

## 0.3.9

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
  - @transcend-io/mcp-server-base@0.4.4

## 0.3.8

### Patch Changes

- ed322d2: Adjust readme to clarify api key requirements
- Updated dependencies [ed322d2]
  - @transcend-io/mcp-server-base@0.4.3

## 0.3.7

### Patch Changes

- 644c65a: Makes assessment_get clearer on which assessment is being fetched

## 0.3.6

### Patch Changes

- Updated dependencies [a9634e4]
  - @transcend-io/mcp-server-base@0.4.2

## 0.3.5

### Patch Changes

- Updated dependencies [a33cfa5]
- Updated dependencies [a33cfa5]
  - @transcend-io/mcp-server-base@0.4.1

## 0.3.4

### Patch Changes

- Updated dependencies [bf7e43d]
  - @transcend-io/privacy-types@5.1.6

## 0.3.3

### Patch Changes

- @transcend-io/privacy-types@5.1.5

## 0.3.2

### Patch Changes

- Updated dependencies [d2822d5]
  - @transcend-io/mcp-server-base@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies [041d5f9]
  - @transcend-io/privacy-types@5.1.4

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
- Updated dependencies [f0e7400]
- Updated dependencies [d6c7dbf]
- Updated dependencies [9d2a663]
  - @transcend-io/privacy-types@5.1.3
  - @transcend-io/mcp-server-base@0.2.0

## 0.0.3

### Patch Changes

- @transcend-io/privacy-types@5.1.2

## 0.0.2

### Patch Changes

- Updated dependencies [ebc2e91]
- Updated dependencies [8984fb5]
  - @transcend-io/privacy-types@5.1.1

## 0.0.1

### Patch Changes

- 29868af: refactor: deduplicate enums and replace inline strings with shared privacy-types

  Add CookieOrderField, DataFlowOrderField, DataFlowType, TriageAction, and ConsentTrackerType enums to privacy-types. Replace z.string() tool params with proper enum types (ScopeName, AssessmentFormTemplateStatus). Enrich admin_create_api_key with TRANSCEND_SCOPES metadata.

- Updated dependencies [a15fed8]
- Updated dependencies [8185679]
- Updated dependencies [29868af]
  - @transcend-io/privacy-types@5.1.0
  - @transcend-io/mcp-server-core@0.1.0
