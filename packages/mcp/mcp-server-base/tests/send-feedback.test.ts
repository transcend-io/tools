import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { describe, expect, it, vi } from 'vitest';

import { requestAuthContext } from '../src/auth-context.js';
import { McpHostClient } from '../src/capabilities/types.js';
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

function feedbackTool() {
  const info = vi.fn();
  return { tool: createSendFeedbackTool({ info }), info };
}

describe('send_feedback', () => {
  it('logs the feedback with the connected host', async () => {
    const { tool, info } = feedbackTool();
    const args = tool.zodSchema.parse({
      kind: SendFeedbackKind.Bug,
      message: 'dsr_list ignored the status filter',
      toolName: 'dsr_list',
    });

    const result = await mcpSessionContext.run(SESSION, () => tool.handler(args));

    expect(result).toMatchObject({ success: true });
    expect(info).toHaveBeenCalledWith(
      MCP_FEEDBACK_LOG_MESSAGE,
      expect.objectContaining({
        kind: SendFeedbackKind.Bug,
        message: 'dsr_list ignored the status filter',
        toolName: 'dsr_list',
        host: McpHostClient.Cursor,
        clientName: 'cursor-vscode',
      }),
    );
  });

  it('logs the organization but never the credentials', async () => {
    const { tool, info } = feedbackTool();
    const args = tool.zodSchema.parse({ kind: SendFeedbackKind.Other, message: 'hello' });

    await requestAuthContext.run(
      { type: 'sessionCookie', cookie: 'secret-cookie', organizationId: 'org-placeholder' },
      () => tool.handler(args),
    );

    const [, data] = info.mock.calls[0];
    expect(data).toMatchObject({ authType: 'sessionCookie', organizationId: 'org-placeholder' });
    expect(JSON.stringify(data)).not.toContain('secret-cookie');
  });

  it('runs without a session or sign-in', async () => {
    const { tool, info } = feedbackTool();
    const args = tool.zodSchema.parse({ kind: SendFeedbackKind.Confusing, message: 'unclear' });

    await expect(tool.handler(args)).resolves.toMatchObject({ success: true });
    expect(tool.requireAuth).toBe(false);
    expect(info).toHaveBeenCalledOnce();
  });

  it('rejects an empty message', () => {
    const { tool } = feedbackTool();
    expect(tool.zodSchema.safeParse({ kind: SendFeedbackKind.Bug, message: '   ' }).success).toBe(
      false,
    );
  });
});
