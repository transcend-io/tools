# @transcend-io/mcp

> **Beta** — this package is under active development. APIs may change without notice.

Unified Transcend MCP Server that combines all domain tools into a single server. This is the "everything in one place" option — install this package when you want access to all 121 Transcend tools at once.

Requires **Node.js ≥ 22.12** (see `engines` in `package.json`).

For local runs from this repository, copy [`secret.env.example`](../../../secret.env.example) to **`secret.env`** at the repo root (gitignored) and set the OAuth environment variables (see **Run from the monorepo**).

## Install

Install the CLI globally:

```bash
npm install -g @transcend-io/mcp
```

Or run from a checkout of this repository (see **Run from the monorepo** below).

## Usage

### stdio (local, default)

```bash
# With OAuth env vars in the environment; from the monorepo use secret.env (see Run from the monorepo)
TRANSCEND_OAUTH_CLIENT_ID=your-client-id \
TRANSCEND_OAUTH_CLIENT_SECRET=your-client-secret \
TRANSCEND_OAUTH_REDIRECT_PORT=your-client-redirect-port \
transcend-mcp
```

The process speaks MCP over **stdio** and is meant to be launched by an MCP client (for example Cursor or Claude Desktop), not used as an interactive shell.

### HTTP (remote hosting)

```bash
TRANSCEND_API_KEY=your-api-key transcend-mcp --transport http --port 3000
```

This starts a Streamable HTTP server at `http://127.0.0.1:3000/mcp` with a health check at `/health`. See [DEPLOYMENT.md](../DEPLOYMENT.md) for Docker, reverse proxy, and production deployment patterns.

### OAuth client setup

OAuth stdio is the recommended path for MCP clients. Requires **org admin** access to create OAuth clients at [app.transcend.io/admin/oauth-clients](https://app.transcend.io/admin/oauth-clients).

1. Create an OAuth client and copy the **client ID** and **client secret**.
2. Choose an available localhost port number, then register `http://127.0.0.1:{port}/callback` on the OAuth client (`{port}` is the number you chose). Use **`127.0.0.1`, not `localhost`**, and ensure the path is `/callback`.
3. Set `TRANSCEND_OAUTH_REDIRECT_PORT` to the same port number.

At startup the server verifies client ID, secret, and redirect URI against Transcend's API. On first tool call the server opens a browser for login. With `TRANSCEND_MCP_EXPERIMENTAL=1`, your MCP client asks you to sign in first; the browser opens only after you accept, and a client that cannot show a prompt returns a sign-in link instead. The login is saved and reused after a restart. Run `npx -y @transcend-io/mcp status` to see where it is saved, and `npx -y @transcend-io/mcp logout` to sign out. See [Saved login](../README.md#saved-login) for the storage options.

**OAuth scopes:** this server requests the union of all domain scopes (see the [scopes table](../README.md#oauth-scopes) in the MCP root README). The signed-in user must hold these permissions.

Full setup, troubleshooting, and multi-server guidance: [MCP root README](../README.md#quick-start-stdio--oauth).

> **API key alternative:** set `TRANSCEND_API_KEY` instead of OAuth vars for stdio (OAuth is disabled when both are set).

### Environment variables

| Variable                         | Required (stdio OAuth) | Default                    | Description                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------- | ---------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TRANSCEND_OAUTH_CLIENT_ID`      | Yes                    | —                          | Client ID from [app.transcend.io/admin/oauth-clients](https://app.transcend.io/admin/oauth-clients)                                                                                                                                                                                                                                         |
| `TRANSCEND_OAUTH_CLIENT_SECRET`  | Yes                    | —                          | Client secret from the same OAuth clients page                                                                                                                                                                                                                                                                                              |
| `TRANSCEND_OAUTH_REDIRECT_PORT`  | Yes                    | —                          | Port number you choose for the OAuth callback server (must be available on your machine); **must match the port in your registered redirect URI**                                                                                                                                                                                           |
| `TRANSCEND_OAUTH_REDIRECT_HOST`  | No                     | `127.0.0.1`                | Loopback host for the OAuth callback (`127.0.0.1` or `::1` for `http://[::1]:{port}/callback`)                                                                                                                                                                                                                                              |
| `TRANSCEND_OAUTH_ISSUER`         | No                     | auto-detected              | OAuth issuer URL; production auto-detects region. Test-only override                                                                                                                                                                                                                                                                        |
| `TRANSCEND_MCP_CREDENTIAL_STORE` | No                     | `auto`                     | Where the OAuth login is saved: `auto`, `keyring`, `file`, or `memory`. See [Saved login](../README.md#saved-login)                                                                                                                                                                                                                         |
| `TRANSCEND_MCP_CONFIG_DIR`       | No                     | `~/.transcend/mcp`         | Directory for the saved login file and its lock files                                                                                                                                                                                                                                                                                       |
| `TRANSCEND_API_KEY`              | No                     | —                          | API key for stdio (alternative to OAuth) or HTTP default auth. Disables OAuth when set alongside client ID                                                                                                                                                                                                                                  |
| `TRANSCEND_API_URL`              | No                     | `https://api.transcend.io` | GraphQL backend API URL (org lookup, non-create tools)                                                                                                                                                                                                                                                                                      |
| `SOMBRA_URL`                     | No                     | _(lazy GraphQL resolve)_   | Sticky **customer ingress** base URL for DSR create and other Sombra REST tools. When unset, resolves `organization.sombra.customerUrl`                                                                                                                                                                                                     |
| `SOMBRA_CUSTOMER_KEY`            | No                     | —                          | Optional self-hosted customer-ingress key. Sent as `X-Sombra-Authorization: Bearer …`. Not needed on multi-tenant Transcend-hosted Sombra                                                                                                                                                                                                   |
| `TRANSCEND_DASHBOARD_URL`        | No                     | `https://app.transcend.io` | Override the admin-dashboard base URL used for deep links returned by tool responses. Intended for local development against staging / fake hosts                                                                                                                                                                                           |
| `TRANSCEND_HTTP_PORT`            | No                     | `3000`                     | HTTP listen port                                                                                                                                                                                                                                                                                                                            |
| `TRANSCEND_HTTP_HOST`            | No                     | `127.0.0.1`                | HTTP listen host                                                                                                                                                                                                                                                                                                                            |
| `TRANSCEND_MCP_CORS_ORIGINS`     | No                     | —                          | Comma-separated allowed CORS origins                                                                                                                                                                                                                                                                                                        |
| `TRANSCEND_MCP_SESSION_TTL_MS`   | No                     | `1800000`                  | Idle session timeout (ms)                                                                                                                                                                                                                                                                                                                   |
| `TRANSCEND_MCP_SERVERS`          | No                     | _(all domains + docs)_     | Comma-separated domain allowlist: `admin`, `assessment`, `config`, `consent`, `customFunctions`, `discovery`, `dsr`, `inventory`, `policy`, `preferences`, `privacyCenter`, `workflows`, and `docs`. Unset keeps the full unified server. Invalid names fail at startup. Pair with `TRANSCEND_CONFIG_RESOURCES` to cap config OAuth scopes. |
| `TRANSCEND_CONFIG_RESOURCES`     | No                     | _(full config server)_     | When `config` is in `TRANSCEND_MCP_SERVERS`, caps config pull/push sections and OAuth scopes (same as `@transcend-io/mcp-server-config`).                                                                                                                                                                                                   |

### MCP client configuration (stdio)

Always launch via the package’s **`transcend-mcp`** binary (`bin` in `package.json`) — for example `npx -y @transcend-io/mcp` or a global `transcend-mcp` after `npm install -g @transcend-io/mcp`. Do not point clients at an internal path such as `node_modules/@transcend-io/mcp/dist/cli.mjs`; that file can move between releases and will break deployments.

```json
{
  "mcpServers": {
    "transcend": {
      "command": "npx",
      "args": ["-y", "@transcend-io/mcp"],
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

2. **Build and run** — `node ./dist/cli.mjs` matches the `transcend-mcp` `bin` (use `node` because `pnpm exec transcend-mcp` may not resolve this package’s own binary in a pnpm workspace):

```bash
# from the repository root — builds the unified server, all domain packages, and mcp-server-base
pnpm exec turbo run build --filter="@transcend-io/mcp..."
set -a && source ./secret.env && set +a
pnpm -F @transcend-io/mcp exec node ./dist/cli.mjs
```

**Alternative:** `./scripts/mcp-run.sh ./packages/mcp/mcp/dist/cli.mjs` (sources `secret.env` when present; run after build).

See [CONTRIBUTING.md](../../../CONTRIBUTING.md#mcp-servers) for workspace layout and `pnpm --filter` workflows.

## Architecture

This package composes all domain MCP packages via `ToolRegistry`, which aggregates tools from each domain (`getConsentTools`, `getDSRTools`, etc.) into a single tool namespace. A composed `TranscendGraphQLClient` mixes in all domain GraphQL capabilities so each tool has access to the API surface it needs.

If 96 tools is too many for your AI agent, install individual domain packages instead — see the [MCP section of the root README](../../../README.md#mcp-servers).

## Related packages

| Package                                     | Binary                           | Domain                            |
| ------------------------------------------- | -------------------------------- | --------------------------------- |
| `@transcend-io/mcp-server-admin`            | `transcend-mcp-admin`            | Organization, users, API keys     |
| `@transcend-io/mcp-server-assessment`       | `transcend-mcp-assessment`       | Privacy assessments               |
| `@transcend-io/mcp-server-consent`          | `transcend-mcp-consent`          | Consent management, cookie triage |
| `@transcend-io/mcp-server-base`             | —                                | Shared infrastructure             |
| `@transcend-io/mcp-server-custom-functions` | `transcend-mcp-custom-functions` | Custom Function authoring         |
| `@transcend-io/mcp-server-discovery`        | `transcend-mcp-discovery`        | Data discovery, classification    |
| `@transcend-io/mcp-server-docs`             | `transcend-mcp-docs`             | Documentation lookup              |
| `@transcend-io/mcp-server-dsr`              | `transcend-mcp-dsr`              | Data subject requests             |
| `@transcend-io/mcp-server-inventory`        | `transcend-mcp-inventory`        | Data inventory, silos, vendors    |
| `@transcend-io/mcp-server-preferences`      | `transcend-mcp-preferences`      | Privacy preferences               |
| `@transcend-io/mcp-server-policy`           | `transcend-mcp-policy`           | Policy Engine (Rego bundles)      |
| `@transcend-io/mcp-server-workflows`        | `transcend-mcp-workflows`        | Workflow configuration            |
