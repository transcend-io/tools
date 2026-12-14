import { z } from 'zod';

import { getRequestAuth } from '../auth-context.js';
import { SimpleLogger } from '../clients/graphql/base.js';
import { resolveMcpPackageVersion } from '../mcp-package-version.js';
import { getMcpSession } from '../mcp-session-context.js';
import { toolCallContext } from '../tool-call-context.js';
import { createToolResult } from './helpers.js';
import { defineTool, type ToolDefinition } from './types.js';

/** Message every feedback log line carries, so log search can facet on it. */
export const MCP_FEEDBACK_LOG_MESSAGE = 'MCP agent feedback';

const MAX_FEEDBACK_CHARS = 4000;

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
  toolName: z.string().trim().min(1).optional().describe('Tool this is about, such as dsr_list.'),
  workaround: z
    .string()
    .trim()
    .min(1)
    .max(MAX_FEEDBACK_CHARS)
    .optional()
    .describe('What you did instead, if anything.'),
});
export type SendFeedbackInput = z.infer<typeof SendFeedbackSchema>;

/**
 * Lets agents report problems with this MCP server to its maintainers.
 *
 * Feedback is written as one structured log line rather than sent to the
 * Transcend API, so it works signed out and on every transport. The line
 * carries the connected host and organization, never credentials.
 */
export function createSendFeedbackTool(
  /** Logger the feedback line is written to */
  logger: Pick<SimpleLogger, 'info'> = new SimpleLogger(),
): ToolDefinition {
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
      const client = getMcpSession()?.client;
      const auth = getRequestAuth();
      logger.info(MCP_FEEDBACK_LOG_MESSAGE, {
        kind,
        message,
        ...(toolName && { toolName }),
        ...(workaround && { workaround }),
        correlationId: toolCallContext.getStore()?.correlationId,
        host: client?.host,
        clientName: client?.clientInfo?.name,
        clientVersion: client?.clientInfo?.version,
        mcpVersion: resolveMcpPackageVersion(),
        authType: auth?.type,
        ...(auth?.type === 'sessionCookie' && { organizationId: auth.organizationId }),
      });
      return createToolResult(true, {
        message: 'Thanks. The feedback was recorded for the Transcend MCP maintainers.',
      });
    },
  });
}
