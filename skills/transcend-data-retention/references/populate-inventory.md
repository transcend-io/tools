# Populate the inventory

## Discovery

- Run structured discovery and classification in the dashboard first when integrations exist.
- MCP: `discovery_list_scans`, `discovery_list_plugins`, `discovery_list_results`, `discovery_write_results`.

## Agent-driven schema mapping

- List silos: `inventory_list_data_silos`.
- For each system, upsert datapoints: `inventory_update_or_create_data_point` with `subDataPoints` for columns.

## Git

```bash
transcend inventory pull --auth="$TRANSCEND_API_KEY" --file=transcend.yml
```

Edit `data-silos` and datapoints, then `transcend inventory diff` and `transcend inventory push`.
