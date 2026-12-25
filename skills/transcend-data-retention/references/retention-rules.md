# Retention rules in inventory

## Types (`RetentionType`)

- `STATED_PERIOD` plus `retentionPeriod` (integer days).
- `LIMITED`, `INDEFINITE`, `OTHER`, `UNSPECIFIED` for policy documentation without a day count.

## Processing activities (tenant / use-case level)

MCP: `inventory_write_processing_activities` with objects like:

```json
{
  "title": "Retailer A — order history",
  "retentionType": "STATED_PERIOD",
  "retentionPeriod": 1825
}
```

YAML: `processing-activities` section with `retentionType` and `retentionPeriod`.

## Field level

MCP: `inventory_update_or_create_data_point` → `subDataPoints[]` with `retentionType` and `retentionPeriod`.

YAML: under `fields`, use `retention-type` and `retention-period`.
