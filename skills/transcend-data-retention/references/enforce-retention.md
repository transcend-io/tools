# Enforce with Custom Functions

## Function type

- **GENERAL** Custom Function on the customer's Sombra.
- Schedule via **Rules Automation** (fixed schedule), not DSR.

## Implementation sketch

1. Fetch rules (GraphQL or `transcend inventory pull` output baked at deploy time).
2. For each `STATED_PERIOD` rule, compute cutoff date from `retentionPeriod` days.
3. Delete in batches; respect `allowedHosts` and `timeoutMs`.
4. Honor `DRY_RUN` env var for first rollout.

## MCP lifecycle

1. `custom_functions_upsert` with `type: GENERAL`, `code`, `allowedHosts`, `timeoutMs`.
2. `custom_functions_test_run` with a minimal payload.
3. `custom_functions_promote_version` when tests pass.

## CLI alternative

`transcend custom-functions push` from `transcend-functions.yml` (see transcend-custom-functions skill).
