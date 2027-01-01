import { McpToolErrorCode } from '@transcend-io/privacy-types';

import { McpClientCapability } from '../capabilities/types.js';
import type { TranscendGraphQLBase } from '../clients/graphql/base.js';
import { ToolError } from '../errors.js';
import {
  isCapabilityAwareTool,
  type CapabilityAwareToolDefinition,
} from './define-tool-with-capabilities.js';
import type { ToolDefinition } from './types.js';

/** Environment variable that makes write tools refuse to run when set to `true`. */
export const TRANSCEND_MCP_READ_ONLY_ENV = 'TRANSCEND_MCP_READ_ONLY';

/**
 * Environment variable that pins writes to one organization URI.
 *
 * When set, a write tool first resolves the authenticated organization and
 * refuses to run unless its URI matches this value exactly.
 */
export const TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI_ENV =
  'TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI';

/** Environment values the write guards read. Injectable so tests can pass a plain object. */
export type WriteGuardEnv = Record<string, string | undefined>;

const ORGANIZATION_URI_QUERY = `
  query McpOrganizationUri {
    organization {
      uri
    }
  }
`;

/**
 * Whether read-only mode is on.
 *
 * Requires `TRANSCEND_MCP_READ_ONLY=true` (case-insensitive, `1` also counts).
 * Unset or any other value keeps writes enabled.
 */
export function readOnlyModeEnabled(env: WriteGuardEnv = process.env): boolean {
  const value = env[TRANSCEND_MCP_READ_ONLY_ENV]?.trim().toLowerCase();
  return value === 'true' || value === '1';
}

/** The pinned organization URI from the environment, or `undefined` when no pin is set. */
export function expectedOrganizationUri(env: WriteGuardEnv = process.env): string | undefined {
  const value = env[TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI_ENV]?.trim();
  return value ? value : undefined;
}

/**
 * Whether a tool writes.
 *
 * A tool counts as a write when either signal says so: the `readOnly` flag is
 * false, or the MCP `readOnlyHint` annotation is false. Treating either one
 * as enough keeps a misannotated tool from slipping past the guards.
 */
export function isWriteTool(tool: ToolDefinition): boolean {
  return tool.readOnly === false || tool.annotations.readOnlyHint === false;
}

/**
 * Resolves the URI of the organization the current credentials belong to.
 *
 * Uses the same `organization` root field as the Sombra context lookup.
 * Returns `undefined` when the response carries no URI.
 */
export async function resolveAuthenticatedOrganizationUri(
  graphql: TranscendGraphQLBase,
): Promise<string | undefined> {
  const data = await graphql.makeRequest<{
    organization?: { uri?: string | null } | null;
  }>(ORGANIZATION_URI_QUERY);
  const uri = data?.organization?.uri?.trim();
  return uri ? uri : undefined;
}

/** Inputs for {@link assertWriteAllowed} and {@link withWriteGuard}. */
export interface WriteGuardOptions {
  /** Environment to read the guard variables from. Defaults to `process.env`. */
  env?: WriteGuardEnv;
  /**
   * Resolves the authenticated organization URI. Takes precedence over
   * `graphql` when both are given. Tests inject this instead of a client.
   */
  resolveOrganizationUri?: () => Promise<string | undefined>;
  /** GraphQL client used to resolve the authenticated organization URI. */
  graphql?: TranscendGraphQLBase;
}

function writeRefusal(toolName: string, reason: string): ToolError {
  return new ToolError(
    McpToolErrorCode.PermissionError,
    `Refusing to run "${toolName}": ${reason}`,
    false,
  );
}

/**
 * Throws when a write must not run in this process.
 *
 * Read-only mode refuses every write. When an expected organization URI is
 * pinned, the authenticated organization is resolved first and a mismatch (or
 * a resolution that yields no URI) refuses the write. Resolution failures
 * fail closed: a pinned server that cannot prove which organization it is
 * signed in to must not write anywhere.
 */
export async function assertWriteAllowed(
  toolName: string,
  options: WriteGuardOptions = {},
): Promise<void> {
  const env = options.env ?? process.env;

  if (readOnlyModeEnabled(env)) {
    throw writeRefusal(
      toolName,
      `${TRANSCEND_MCP_READ_ONLY_ENV} is true, so this server is read-only. ` +
        `Unset ${TRANSCEND_MCP_READ_ONLY_ENV} to allow writes.`,
    );
  }

  const expected = expectedOrganizationUri(env);
  if (!expected) {
    return;
  }

  const graphql = options.graphql;
  const resolve =
    options.resolveOrganizationUri ??
    (graphql ? () => resolveAuthenticatedOrganizationUri(graphql) : undefined);
  if (!resolve) {
    throw writeRefusal(
      toolName,
      `${TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI_ENV} is set to "${expected}" but no way to ` +
        'resolve the authenticated organization was provided, so this write cannot be ' +
        'checked against it.',
    );
  }

  let actual: string | undefined;
  try {
    actual = await resolve();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw writeRefusal(
      toolName,
      `could not resolve the authenticated organization (${message}), so this write cannot ` +
        `be checked against ${TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI_ENV} "${expected}".`,
    );
  }

  if (!actual) {
    throw writeRefusal(
      toolName,
      `the authenticated organization has no URI, so this write cannot be checked against ` +
        `${TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI_ENV} "${expected}".`,
    );
  }

  if (actual !== expected) {
    throw writeRefusal(
      toolName,
      `the authenticated organization is "${actual}" but ` +
        `${TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI_ENV} is "${expected}". ` +
        'Sign in to the expected organization or unset the pin to allow this write.',
    );
  }
}

type ToolHandler = ToolDefinition['handler'];

/** Wraps one handler so the write guards run before the real handler. */
function guardHandler(
  toolName: string,
  handler: ToolHandler,
  options: WriteGuardOptions,
): ToolHandler {
  return async (args: Parameters<ToolHandler>[0]) => {
    await assertWriteAllowed(toolName, options);
    return handler(args);
  };
}

/**
 * Returns the tool with the write guards in front of its handler.
 *
 * A read tool's own handler passes through untouched. For capability-aware
 * tools, each variant handler is guarded too, because variant resolution swaps
 * the handler after registration, and any app-only companion tools are guarded
 * on their own read/write flags.
 */
export function withWriteGuard(
  tool: ToolDefinition,
  options: WriteGuardOptions = {},
): ToolDefinition {
  const guarded: ToolDefinition = isWriteTool(tool)
    ? { ...tool, handler: guardHandler(tool.name, tool.handler, options) }
    : tool;

  if (!isCapabilityAwareTool(tool)) {
    return guarded;
  }

  const capabilityAware = tool as CapabilityAwareToolDefinition;
  const variants = { ...capabilityAware.variants };
  const elicitation = variants[McpClientCapability.Elicitation];
  if (elicitation && isWriteTool(tool)) {
    variants[McpClientCapability.Elicitation] = {
      ...elicitation,
      handler: guardHandler(tool.name, elicitation.handler, options),
    };
  }
  const mcpApp = variants[McpClientCapability.McpApp];
  if (mcpApp) {
    variants[McpClientCapability.McpApp] = {
      ...mcpApp,
      handler: isWriteTool(tool)
        ? guardHandler(tool.name, mcpApp.handler, options)
        : mcpApp.handler,
      appOnlyTools: mcpApp.appOnlyTools?.map((companion) => withWriteGuard(companion, options)),
    };
  }

  return { ...guarded, variants } as CapabilityAwareToolDefinition;
}

/** Applies {@link withWriteGuard} to every tool in a server's tool list. */
export function applyWriteGuards(
  tools: readonly ToolDefinition[],
  options: WriteGuardOptions = {},
): ToolDefinition[] {
  return tools.map((tool) => withWriteGuard(tool, options));
}
