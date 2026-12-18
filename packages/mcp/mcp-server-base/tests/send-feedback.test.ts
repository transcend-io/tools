import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { McpToolErrorCode } from '@transcend-io/privacy-types';
import { describe, expect, it, vi } from 'vitest';

import { getRequestAuth } from '../src/auth-context.js';
import type { AuthCredentials } from '../src/auth.js';
import { McpHostClient } from '../src/capabilities/types.js';
import { ToolError } from '../src/errors.js';
import { mcpSessionContext, type McpSession } from '../src/mcp-session-context.js';
import {
  createSendFeedbackTool,
  MCP_FEEDBACK_LOG_MESSAGE,
  SendFeedbackKind,
} from '../src/tools/send-feedback.js';

const SESSION: McpSession = {
  client: {
    capabilities: new Set(),
    host: McpHostClient.Cursor,
    clientInfo: { name: 'cursor-vscode', version: '1.0.0' },
  },
  server: {} as Server,
};

const API_KEY_AUTH: AuthCredentials = { type: 'apiKey', apiKey: 'secret-api-key' };

function feedbackTool(auth: AuthCredentials | null, makeRequest = vi.fn().mockResolvedValue({})) {
  const info = vi.fn();
  const tool = createSendFeedbackTool({
    graphql: { effectiveAuth: () => auth, makeRequest },
    logger: { info },
  });
  return { tool, info, makeRequest };
}

describe('send_feedback', () => {
  it('stores the feedback through the API when signed in', async () => {
    const { tool, info, makeRequest } = feedbackTool(API_KEY_AUTH);
    let authDuringRequest: AuthCredentials | null = null;
    makeRequest.mockImplementation(async () => {
      authDuringRequest = getRequestAuth();
      return {};
    });
    const args = tool.zodSchema.parse({
      kind: SendFeedbackKind.Bug,
      message: 'dsr_list ignored the status filter',
      toolName: 'dsr_list',
    });

    const result = await tool.handler(args);

    expect(result).toMatchObject({ success: true });
    expect(makeRequest).toHaveBeenCalledOnce();
    expect(makeRequest.mock.calls[0][1]).toEqual({
      input: {
        kind: SendFeedbackKind.Bug,
        message: 'dsr_list ignored the status filter',
        toolName: 'dsr_list',
        workaround: undefined,
      },
    });
    expect(authDuringRequest).toEqual(API_KEY_AUTH);
    expect(info).not.toHaveBeenCalled();
  });

  it('logs the feedback with the API error when the API call fails for another reason', async () => {
    const { tool, info } = feedbackTool(
      API_KEY_AUTH,
      vi.fn().mockRejectedValue(new Error('Cannot query field "createMcpFeedbackReport"')),
    );
    const args = tool.zodSchema.parse({ kind: SendFeedbackKind.Other, message: 'hello' });
    const result = await mcpSessionContext.run(SESSION, () => tool.handler(args));

    expect(result).toMatchObject({ success: true });
    expect(info).toHaveBeenCalledWith(
      MCP_FEEDBACK_LOG_MESSAGE,
      expect.objectContaining({
        kind: SendFeedbackKind.Other,
        message: 'hello',
        storeError: 'Cannot query field "createMcpFeedbackReport"',
        authType: 'apiKey',
        host: McpHostClient.Cursor,
        clientName: 'cursor-vscode',
      }),
    );
    expect(JSON.stringify(info.mock.calls[0][1])).not.toContain('secret-api-key');
  });

  it('returns an error and logs nothing when signed out', async () => {
    const { tool, info, makeRequest } = feedbackTool(null);
    const args = tool.zodSchema.parse({ kind: SendFeedbackKind.Confusing, message: 'unclear' });

    const result = await tool.handler(args);

    expect(result).toMatchObject({ success: false, code: McpToolErrorCode.AuthError });
    expect(tool.requireAuth).toBe(false);
    expect(makeRequest).not.toHaveBeenCalled();
    expect(info).not.toHaveBeenCalled();
  });

  it.each([
    ['rejects the credentials', McpToolErrorCode.AuthError],
    ['rate-limits the organization', McpToolErrorCode.RateLimited],
  ])('returns an error and logs nothing when the API %s', async (_, code) => {
    const { tool, info } = feedbackTool(
      API_KEY_AUTH,
      vi.fn().mockRejectedValue(new ToolError(code, 'refused', false)),
    );
    const args = tool.zodSchema.parse({ kind: SendFeedbackKind.Bug, message: 'hello' });

    const result = await tool.handler(args);

    expect(result).toMatchObject({ success: false, code });
    expect(info).not.toHaveBeenCalled();
  });

  it('logs the organization but not the cookie when a session-cookie call fails', async () => {
    const { tool, info } = feedbackTool(
      { type: 'sessionCookie', cookie: 'secret-cookie', organizationId: 'org-placeholder' },
      vi.fn().mockRejectedValue(new Error('Forbidden')),
    );
    const args = tool.zodSchema.parse({ kind: SendFeedbackKind.Other, message: 'hello' });

    await tool.handler(args);

    const [, data] = info.mock.calls[0];
    expect(data).toMatchObject({ authType: 'sessionCookie', organizationId: 'org-placeholder' });
    expect(JSON.stringify(data)).not.toContain('secret-cookie');
  });

  it('rejects an empty message', () => {
    const { tool } = feedbackTool(null);
    expect(tool.zodSchema.safeParse({ kind: SendFeedbackKind.Bug, message: '   ' }).success).toBe(
      false,
    );
  });
});
