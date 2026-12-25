---
name: transcend-data-retention
description: Scaffolds data inventory retention rules and a scheduled General Custom Function to enforce them via MCP and transcend.yml. Use for time-based deletion, rolling retention, or processor multi-tenant retention maps.
compatibility: Requires Node.js 22.12+, Transcend MCP (@transcend-io/mcp), and single-tenant or self-hosted Sombra for Custom Functions.
---

# Transcend data retention (code-managed)

Use the data inventory as the retention rule database. Enforce rules with a **General Custom Function** on a **Rules Automation** schedule, not DSR workflows.

## Workflow

1. Read [references/populate-inventory.md](references/populate-inventory.md) and ensure silos, datapoints, and fields exist (discovery, MCP, or `transcend inventory pull`).
2. Read [references/retention-rules.md](references/retention-rules.md). Write rules to processing activities and/or field-level sub-datapoints.
3. Read [references/enforce-retention.md](references/enforce-retention.md). Implement, test, and promote the function; wire a cron rule.
4. Copy templates from `templates/` when the repo has no scaffold yet.

## MCP tools (unified server)

| Tool                                    | Role                                                            |
| --------------------------------------- | --------------------------------------------------------------- |
| `inventory_list_*`                      | Read silos, datapoints, fields, processing activities           |
| `inventory_write_processing_activities` | Bulk upsert activities with `retentionType` / `retentionPeriod` |
| `inventory_update_or_create_data_point` | Field-level `subDataPoints[].retentionType` / `retentionPeriod` |
| `custom_functions_*`                    | Author and promote the enforcer                                 |
| `config_pull` / `config_push`           | Sync `transcend.yml` when the customer uses inventory-as-code   |

## Guardrails

- Periods are **days** in the API and inventory.
- Start with `DRY_RUN` logging; never log personal data in production runs.
- Do not submit per-person DSR workflows for rolling retention.
- Custom Functions do not invoke Transcend catalog integrations; call customer APIs or SQL via allowed hosts.
- Never commit API keys; use `<<parameters.*>>` in `transcend-functions.yml`.

## Documentation

- Public guide: [Enforce data retention with code](https://docs.transcend.io/docs/data-inventory/enforce-data-retention/) (docs.transcend.io).
- Custom Functions skill: [transcend-custom-functions](../transcend-custom-functions/SKILL.md).
