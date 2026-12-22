# @transcend-io/mcp-server-inventory

> **Beta** — this package is under active development. APIs may change without notice.

Transcend MCP Server for data inventory management. Provides tools for managing data silos (integrations), data points, vendors, categories, identifiers, business entities, data subjects, processing activities, and custom fields.

Requires **Node.js ≥ 22.12** (see `engines` in `package.json`).

For local runs from this repository, copy [`secret.env.example`](../../../secret.env.example) to **`secret.env`** at the repo root (gitignored) and set the OAuth environment variables (see **Run from the monorepo**).

## Install

Install the CLI globally:

```bash
npm install -g @transcend-io/mcp-server-inventory
```

Or run from a checkout of this repository (see **Run from the monorepo** below).

## Usage

```bash
# With OAuth env vars in the environment; from the monorepo use secret.env (see Run from the monorepo)
TRANSCEND_OAUTH_CLIENT_ID=your-client-id \
TRANSCEND_OAUTH_CLIENT_SECRET=your-client-secret \
TRANSCEND_OAUTH_REDIRECT_PORT=your-client-redirect-port \
transcend-mcp-inventory
```

The process speaks MCP over **stdio** and is meant to be launched by an MCP client (for example Cursor or Claude Desktop), not used as an interactive shell.

### OAuth client setup

OAuth stdio is the recommended path for MCP clients (Cursor, Claude Desktop). Requires **org admin** access to create OAuth clients.

1. Navigate to [app.transcend.io/admin/oauth-clients](https://app.transcend.io/admin/oauth-clients) and create an OAuth client.
2. Copy the **client ID** and **client secret**.
3. Choose an available localhost port number, then register `http://127.0.0.1:{port}/callback` on the OAuth client (`{port}` is the number you chose). Use **`127.0.0.1`, not `localhost`**, and ensure the path is `/callback`. Set `TRANSCEND_OAUTH_REDIRECT_PORT` to the same port number.

At startup the server verifies client ID, secret, and redirect URI. On first tool call the server opens a browser for login. With `TRANSCEND_MCP_EXPERIMENTAL=1`, your MCP client asks you to sign in first; the browser opens only after you accept. The login is saved and reused after a restart; see [Saved login](../README.md#saved-login).

**OAuth scopes:** `ViewDataMap`, `ViewAssignedIntegrations`, `ManageDataMap`, `ManageAssignedIntegrations`, `ViewDataInventory`, `ViewAssignedDataInventory`, `ManageDataInventory`, `ManageAssignedDataInventory`, `ViewAuditEvents`. The signed-in user must hold these permissions. See [`src/scopes.ts`](./src/scopes.ts).

Full setup, troubleshooting, and multi-server guidance: [MCP root README](../README.md#oauth-client-setup).

> **API key alternative:** set `TRANSCEND_API_KEY` instead of OAuth vars for stdio (OAuth is disabled when both are set).

### MCP client configuration

`npx` runs the package’s `transcend-mcp-inventory` binary (see `bin` in `package.json`).

```json
{
  "mcpServers": {
    "transcend-inventory": {
      "command": "npx",
      "args": ["-y", "@transcend-io/mcp-server-inventory"],
      "env": {
        "TRANSCEND_OAUTH_CLIENT_ID": "your-client-id",
        "TRANSCEND_OAUTH_CLIENT_SECRET": "your-client-secret",
        "TRANSCEND_OAUTH_REDIRECT_PORT": "your-client-redirect-port"
      }
    }
  }
}
```

When developing in this repository, reuse the same variable names from root **`secret.env`** in the `env` block, or use your client’s env-file support if it has one.

### Run from the monorepo

1. **Credentials** — From the repository root, copy [`secret.env.example`](../../../secret.env.example) to **`secret.env`** and set `TRANSCEND_OAUTH_CLIENT_ID`, `TRANSCEND_OAUTH_CLIENT_SECRET`, and `TRANSCEND_OAUTH_REDIRECT_PORT` (and optional URL overrides).

2. **Build and run** — `node ./dist/cli.mjs` matches the `transcend-mcp-inventory` `bin` (use `node` because `pnpm exec transcend-mcp-inventory` may not resolve this package’s own binary in a pnpm workspace):

```bash
# from the repository root
pnpm exec turbo run build --filter="@transcend-io/mcp-server-inventory..."
set -a && source ./secret.env && set +a
pnpm -F @transcend-io/mcp-server-inventory exec node ./dist/cli.mjs
```

**Alternative:** `./scripts/mcp-run.sh ./packages/mcp/mcp-server-inventory/dist/cli.mjs` (sources `secret.env` when present; run after build).

See [CONTRIBUTING.md](../../../CONTRIBUTING.md#mcp-servers) for workspace layout and `pnpm --filter` workflows.

### Environment variables

| Variable                        | Required (stdio OAuth) | Default                                    | Description                                                                                                                                       |
| ------------------------------- | ---------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TRANSCEND_OAUTH_CLIENT_ID`     | Yes                    | —                                          | Client ID from [app.transcend.io/admin/oauth-clients](https://app.transcend.io/admin/oauth-clients)                                               |
| `TRANSCEND_OAUTH_CLIENT_SECRET` | Yes                    | —                                          | Client secret from the same OAuth clients page                                                                                                    |
| `TRANSCEND_OAUTH_REDIRECT_PORT` | Yes                    | —                                          | Port number you choose for the OAuth callback server (must be available on your machine); **must match the port in your registered redirect URI** |
| `TRANSCEND_OAUTH_REDIRECT_HOST` | No                     | `127.0.0.1`                                | Loopback host for the OAuth callback (`127.0.0.1` or `::1` for `http://[::1]:{port}/callback`)                                                    |
| `TRANSCEND_OAUTH_ISSUER`        | No                     | auto-detected                              | OAuth issuer URL; production auto-detects region. Test-only override                                                                              |
| `TRANSCEND_API_KEY`             | No                     | —                                          | API key for stdio (alternative to OAuth). Disables OAuth when set alongside client ID                                                             |
| `TRANSCEND_API_URL`             | No                     | `https://api.transcend.io`                 | GraphQL backend API URL (matches CLI convention)                                                                                                  |
| `SOMBRA_URL`                    | No                     | `https://multi-tenant.sombra.transcend.io` | Sombra REST API URL (matches CLI / SDK convention)                                                                                                |

**Monorepo:** keep these in root **`secret.env`** (from [`secret.env.example`](../../../secret.env.example)); see **Run from the monorepo**.

## Tools

- `inventory_list_data_silos` — List data silos (optional `text` / `titles` / `customSiloConnectionStrategy` filters)
- `inventory_get_data_silo` — Get data silo details (vendor, purposes, owners, subjects, metadata, `sombraId`, `customSiloConnectionStrategy`)
- `inventory_list_catalog_integrations` — Search the integration catalog for valid `integrationName` values (optional `text` filter)
- `inventory_write_data_silo` — Create or update a data silo (`integrationName` to create, `dataSiloId` to update; owners/vendor/purposes in the same call; pass `sombraId` when creating `customFunction`)
- `inventory_list_data_points` — List data points (optional `dataSiloId` and `text` filters)
- `inventory_update_or_create_data_point` — Create/update a datapoint and field-level purpose assignments
- `inventory_list_sub_data_points` — List sub-data points (includes purposes and categories)
- `inventory_list_categories` — List data category subcategories (optional `text` filter; includes ids)
- `inventory_write_category` — Create or update a data category subcategory (upsert by name+category or id)
- `inventory_list_processing_purposes` — List processing purpose subcategories (optional `text` filter)
- `inventory_write_processing_purpose` — Create or update a processing purpose subcategory
- `inventory_list_identifiers` — List identifiers
- `inventory_write_identifiers` — Create or update identifiers in bulk (matched by name; `identifiers` section of `transcend.yml`)
- `inventory_list_vendors` — List vendors (contact / DPA / website fields; optional `text` filter)
- `inventory_write_vendor` — Create or update a vendor (upsert by title or id)
- `inventory_list_business_entities` — List business entities
- `inventory_write_business_entities` — Create or update business entities in bulk (matched by title)
- `inventory_list_data_subjects` — List data subject types
- `inventory_write_data_subjects` — Create or update data subject types in bulk (matched by type)
- `inventory_list_processing_activities` — List processing activities in `transcend.yml` shape
- `inventory_write_processing_activities` — Create or update processing activities in bulk (matched by title)
- `inventory_list_custom_fields` — List custom fields (attribute keys and values) in `transcend.yml` shape
- `inventory_write_custom_fields` — Create or update custom fields in bulk (matched by name)
- `inventory_analyze` — Analyze inventory data
- `admin_list_audit_events` — List configuration audit trail events grouped by transaction (defaults to data-inventory events on this server)
- `admin_get_audit_transaction` — Get one audit transaction with full before and after state

## Related packages

Also available as part of the unified [`@transcend-io/mcp`](../mcp/README.md), which includes all domains. See the [root README](../../../README.md#mcp-servers) for the full list.
