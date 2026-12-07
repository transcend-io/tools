import {
  McpToolErrorCode,
  type McpToolErrorCode as McpToolErrorCodeType,
} from '@transcend-io/privacy-types';

/**
 * Stable GraphQL `errors[].extensions.code` for missing route scopes.
 * Emitted by the Transcend GraphQL server; MCP maps it to {@link McpToolErrorCode.PermissionError}.
 */
export const GRAPHQL_ACCESS_DENIED_CODE = 'ACCESS_DENIED' as const;

/** A single GraphQL error payload (message + optional extensions). */
export interface GraphQLErrorItem {
  /** Human-readable error message */
  message: string;
  /** Structured extensions from the GraphQL server */
  extensions?: Record<string, unknown>;
}

export class ToolError extends Error {
  public readonly code: McpToolErrorCodeType;
  public readonly retryable: boolean;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: McpToolErrorCodeType,
    message: string,
    retryable: boolean = false,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ToolError';
    this.code = code;
    this.retryable = retryable;
    this.details = details;
  }
}

export function classifyHttpError(status: number, body: string): ToolError {
  if (status === 401 || status === 403) {
    return new ToolError(
      McpToolErrorCode.AuthError,
      `Authentication failed (${status}): ${body}`,
      false,
    );
  }
  if (status === 404) {
    return new ToolError(McpToolErrorCode.NotFound, `Resource not found (404): ${body}`, false);
  }
  if (status === 429) {
    return new ToolError(McpToolErrorCode.RateLimited, `Rate limited (429): ${body}`, true);
  }
  if (status >= 400 && status < 500) {
    return new ToolError(McpToolErrorCode.ApiError, `Client error (${status}): ${body}`, false);
  }
  return new ToolError(McpToolErrorCode.ApiError, `Server error (${status}): ${body}`, true);
}

/**
 * Matches the two messages the backend sends for a missing resource, because it
 * attaches no `extensions.code` to them: "Request not found" and
 * "DataSilo Unauthorized data silo id" (an id that is not in the caller's organization).
 */
const GRAPHQL_NOT_FOUND_PATTERN = /\bnot found\b|\bunauthorized\b.+\bid\b/i;

/**
 * Map GraphQL `errors[]` to a {@link ToolError}.
 *
 * When any error has `extensions.code === "ACCESS_DENIED"`, returns
 * {@link McpToolErrorCode.PermissionError} with optional `route` / `requiredScopes`
 * details from the first such error. When a message reports a missing resource,
 * returns {@link McpToolErrorCode.NotFound}. Otherwise returns {@link McpToolErrorCode.ApiError}.
 */
export function classifyGraphQLErrors(errors: GraphQLErrorItem[]): ToolError {
  const errorMessages = errors.map((e) => e.message).join('; ');
  const message = `GraphQL errors: ${errorMessages}`;

  const accessDenied = errors.find((e) => e.extensions?.code === GRAPHQL_ACCESS_DENIED_CODE);

  if (!accessDenied) {
    const code = GRAPHQL_NOT_FOUND_PATTERN.test(errorMessages)
      ? McpToolErrorCode.NotFound
      : McpToolErrorCode.ApiError;
    return new ToolError(code, message, false);
  }

  const details: Record<string, unknown> = {};
  const { extensions } = accessDenied;

  if (typeof extensions?.route === 'string') {
    details.route = extensions.route;
  }
  if (Array.isArray(extensions?.requiredScopes)) {
    details.requiredScopes = extensions.requiredScopes.filter(
      (scope): scope is string => typeof scope === 'string',
    );
  }

  return new ToolError(
    McpToolErrorCode.PermissionError,
    message,
    false,
    Object.keys(details).length > 0 ? details : undefined,
  );
}
