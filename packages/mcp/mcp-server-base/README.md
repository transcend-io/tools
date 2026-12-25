# @transcend-io/mcp-server-base

> **Beta** — this package is under active development. APIs may change without notice.

Shared infrastructure for all Transcend MCP Server packages. Provides the base GraphQL and REST clients, tool type definitions, validation helpers, error handling, and the `createMCPServer` factory used by each domain server.

Requires **Node.js ≥ 22.12** (see `engines` in `package.json`) when building or importing this library.

## Install

This package is **not** a standalone MCP CLI: it has no `bin`. Domain servers and the unified `mcp` package depend on it. In this repository it is consumed as `workspace:*`; when published to npm, downstream packages will list it as a normal dependency.

For development, use a checkout of this repository (see **Development** below).

OAuth credentials for running a domain or unified MCP server locally belong in the repository root **`secret.env`** (copy from [`secret.env.example`](../../../secret.env.example)); see [CONTRIBUTING.md](../../../CONTRIBUTING.md#mcp-servers). Create the OAuth client at [app.transcend.io/admin/oauth-clients](https://app.transcend.io/admin/oauth-clients) and set `TRANSCEND_OAUTH_CLIENT_ID`, `TRANSCEND_OAUTH_CLIENT_SECRET`, and `TRANSCEND_OAUTH_REDIRECT_PORT`. The redirect URI must exactly match `http://127.0.0.1:{port}/callback`, where `{port}` is an available port number you choose on your machine — see the domain package READMEs and [MCP root README](../README.md#oauth-client-setup) for setup details.

## What's inside

- **`AuthCredentials`** — Discriminated union type representing OAuth token, API key, or session cookie authentication. The `authHeaders()` helper converts credentials into the correct outbound HTTP headers.
- **`resolveAuth` / `tryResolveAuth`** — Resolves `AuthCredentials` from inbound HTTP headers (session cookie, API key) or environment. `resolveAuth` throws when no auth is found; `tryResolveAuth` returns `null` (used during auth-free MCP initialization).
- **`requestAuthContext` / `getRequestAuth`** — `AsyncLocalStorage`-based per-request auth context. In HTTP transport, each inbound request's credentials are stored here so that downstream clients use the correct auth without shared mutable state. Concurrent requests with different users' credentials are fully isolated.
- **`ensureOAuthStartupReady` / `ensureLazyOAuthAuth`** — Validates OAuth env vars at startup and performs OAuth login on first tool call in stdio mode (browser opens by default). Set `TRANSCEND_MCP_EXPERIMENTAL=1` to ask in the host before opening the browser; a host that cannot show a prompt gets a sign-in link in the tool error. The login is saved in the credential store that `TRANSCEND_MCP_CREDENTIAL_STORE` selects (OS keychain by default) and reused after a restart. Set `TRANSCEND_MCP_NO_BROWSER=1` to log the sign-in URL instead of opening a browser.
- **`runOAuthLoginCommand`** — Handles the `status`, `logout`, and `logout --all` subcommands that show or remove the saved login. `createMCPServer` calls it before it starts a server. Restart the MCP client after `logout` so the running server drops its in-memory login.
- **`TranscendGraphQLBase`** — Base GraphQL client with query execution, pagination, and logging. Accepts `AuthCredentials | null` for initial/default auth and reads per-request overrides from `requestAuthContext`. Domain packages extend this via mixin classes.
- **`TranscendRestClient`** — REST client for the Sombra API. Same auth model as `TranscendGraphQLBase`.
- **`createMCPServer`** — Bootstraps an MCP server (stdio or HTTP) from a list of tool definitions and client factories.
- **`buildMcpServer`** — Creates an MCP `Server` with ListTools/CallTool handlers from `ToolDefinition[]` without connecting a transport.
- **`runMcpHttp`** — Starts an Express-based Streamable HTTP server with per-session Server instances, SSE resume, health check, and CORS. Wraps each inbound request in `requestAuthContext.run()` for per-request auth isolation.
- **`parseTransportArgs`** — Parses `--transport`, `--port`, `--host`, and related CLI flags / env vars.
- **`InMemoryEventStore`** — In-memory SSE event store for session resumability.
- **Tool helpers** — `validateArgs`, `createToolResult`, `createListResult`, common Zod schemas (`PaginationSchema`), and shared TypeScript types (`ToolDefinition`, `ToolClients`, `ToolAnnotations`).
- **Error utilities** — `ToolError`, `ErrorCode`, `classifyHttpError`, `classifyGraphQLErrors` for consistent error responses (including `PERMISSION_ERROR` for GraphQL `ACCESS_DENIED`).
- **Write guards** — `applyWriteGuards` / `withWriteGuard` wrap write tools so `TRANSCEND_MCP_READ_ONLY=true` refuses writes, and `TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI` pins writes to one organization (resolved via the `organization { uri }` query, fail-closed). Servers opt in per tool list, as the config and consent servers do.

## Usage

This package is not intended to be installed directly by end users. It is a `workspace:*` dependency consumed by each domain MCP package and the umbrella server.

```ts
import {
  createMCPServer,
  TranscendGraphQLBase,
  TranscendRestClient,
  validateArgs,
  createToolResult,
  z,
} from '@transcend-io/mcp-server-base';
```

## Development

From the repository root:

```bash
pnpm -F @transcend-io/mcp-server-base build
pnpm -F @transcend-io/mcp-server-base test
```

To run a composed server against the real API, configure root **`secret.env`** with OAuth credentials and follow **Run from the monorepo** in [`mcp`](../mcp/README.md) or any domain package README.

See [CONTRIBUTING.md](../../../CONTRIBUTING.md#mcp-servers) for working across MCP packages and adding tools.

## Related packages

See the [MCP section of the root README](../../../README.md#mcp-servers) for the full package list and install guide.
