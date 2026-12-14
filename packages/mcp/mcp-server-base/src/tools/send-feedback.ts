import { McpToolErrorCode } from '@transcend-io/privacy-types';
import { z } from 'zod';

import { requestAuthContext } from '../auth-context.js';
import { SimpleLogger, type TranscendGraphQLBase } from '../clients/graphql/base.js';
import { ToolError } from '../errors.js';
import { resolveMcpPackageVersion } from '../mcp-package-version.js';
import { getMcpSession } from '../mcp-session-context.js';
import { getLazyOAuthCredentials } from '../oauth/lazy-auth.js';
import { toolCallContext } from '../tool-call-context.js';
import { createToolResult } from './helpers.js';
import { defineTool, type ToolDefinition } from './types.js';

/** Message every feedback log line carries, so log search can facet on it. */
export const MCP_FEEDBACK_LOG_MESSAGE = 'MCP agent feedback';

const MAX_FEEDBACK_CHARS = 4000;
const MAX_TOOL_NAME_CHARS = 255;

const CREATE_MCP_FEEDBACK_REPORT = `
  mutation SendMcpFeedback($input: CreateMcpFeedbackReportInput!) {
    createMcpFeedbackReport(input: $input) {
      mcpFeedbackReport {
        id
      }
    }
  }
`;

export const SendFeedbackKind = {
  /** A tool errored or returned wrong data */
  Bug: 'BUG',
  /** No tool covers what the user asked for */
  MissingCapability: 'MISSING_CAPABILITY',
  /** A description, argument, or result was unclear or misleading */
  Confusing: 'CONFUSING',
  /** The task succeeded only after a retry or a workaround */
  Workaround: 'WORKAROUND',
  /** Anything else worth telling the maintainers */
  Other: 'OTHER',
} as const;

export const SendFeedbackSchema = z.object({
  kind: z
    .enum(SendFeedbackKind)
    .describe(
      'BUG: a tool failed or returned wrong data. MISSING_CAPABILITY: no tool fits. ' +
        'CONFUSING: unclear description or result. WORKAROUND: worked only after a retry.',
    ),
  message: z
    .string()
    .trim()
    .min(1)
    .max(MAX_FEEDBACK_CHARS)
    .describe(
      'What happened versus what you expected, with the arguments and error. ' +
        'No secrets or personal data.',
    ),
  toolName: z
    .string()
    .trim()
    .min(1)
    .max(MAX_TOOL_NAME_CHARS)
    .optional()
    .describe('Tool this is about, such as dsr_list.'),
  workaround: z
    .string()
    .trim()
    .min(1)
    .max(MAX_FEEDBACK_CHARS)
    .optional()
    .describe('What you did instead, if anything.'),
});
export type SendFeedbackInput = z.infer<typeof SendFeedbackSchema>;

const FEEDBACK_SENT_RESULT = createToolResult(true, {
  message: 'Thanks. The feedback was sent to the Transcend MCP maintainers.',
});

/**
 * Lets agents report problems with this MCP server to its maintainers.
 *
 * Signed-in calls store the feedback in the organization through the
 * `createMcpFeedbackReport` mutation. Signed-out, rejected, and rate-limited
 * calls get an error and write nothing, so anonymous or looping callers cannot
 * fill the logs. Other failures, such as an API that lacks the mutation, write
 * one structured log line instead. The tool never prompts for sign-in, and the
 * log line never carries credentials.
 */
export function createSendFeedbackTool({
  graphql,
  logger = new SimpleLogger(),
}: {
  /** Client the mutation is sent with */
  graphql: Pick<TranscendGraphQLBase, 'effectiveAuth' | 'makeRequest'>;
  /** Logger the fallback line is written to */
  logger?: Pick<SimpleLogger, 'info'>;
}): ToolDefinition {
  return defineTool({
    name: 'send_feedback',
    description:
      'Report a problem with these Transcend tools to their maintainers: a tool failed or ' +
      'returned wrong data, no tool fits the task, a description was confusing, or you ' +
      'had to work around a tool. Send each issue once. Changes no data.',
    category: 'Feedback',
    readOnly: false,
    requireAuth: false,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    zodSchema: SendFeedbackSchema,
    handler: async ({ kind, message, toolName, workaround }) => {
      const auth = graphql.effectiveAuth() ?? getLazyOAuthCredentials();
      if (!auth) {
        return createToolResult(false, undefined, 'Sign in to Transcend to send feedback.', {
          code: McpToolErrorCode.AuthError,
          retryable: false,
        });
      }

      let storeError: string;
      try {
        await requestAuthContext.run(auth, () =>
          graphql.makeRequest(
            CREATE_MCP_FEEDBACK_REPORT,
            { input: { kind, message, toolName, workaround } },
            { retries: 0, timeout: 10_000 },
          ),
        );
        return FEEDBACK_SENT_RESULT;
      } catch (error) {
        if (
          error instanceof ToolError &&
          (error.code === McpToolErrorCode.AuthError || error.code === McpToolErrorCode.RateLimited)
        ) {
          return createToolResult(false, undefined, `Feedback was not sent: ${error.message}`, {
            code: error.code,
            retryable: false,
          });
        }
        storeError = error instanceof Error ? error.message : String(error);
      }

      const client = getMcpSession()?.client;
      logger.info(MCP_FEEDBACK_LOG_MESSAGE, {
        kind,
        message,
        ...(toolName && { toolName }),
        ...(workaround && { workaround }),
        storeError,
        correlationId: toolCallContext.getStore()?.correlationId,
        host: client?.host,
        clientName: client?.clientInfo?.name,
        clientVersion: client?.clientInfo?.version,
        mcpVersion: resolveMcpPackageVersion(),
        authType: auth.type,
        ...(auth.type === 'sessionCookie' && { organizationId: auth.organizationId }),
      });
      return FEEDBACK_SENT_RESULT;
    },
  });
}
