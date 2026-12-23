import { ScopeName } from '@transcend-io/privacy-types';
import { describe, expect, it } from 'vitest';

import {
  MCP_SERVER_OAUTH_SCOPES,
  TranscendMcpServer,
  getMcpServerOAuthScopes,
} from './oauthScopes.js';

describe('MCP server OAuth scopes', () => {
  it('defines non-empty scopes for every server', () => {
    for (const server of Object.values(TranscendMcpServer)) {
      expect(MCP_SERVER_OAUTH_SCOPES[server].length).toBeGreaterThan(0);
      expect(getMcpServerOAuthScopes(server)).toEqual(MCP_SERVER_OAUTH_SCOPES[server]);
    }
  });

  it('grants ViewAuditEvents to every audit-enabled server, but not Policy', () => {
    for (const server of Object.values(TranscendMcpServer)) {
      if (server === TranscendMcpServer.Policy) {
        expect(MCP_SERVER_OAUTH_SCOPES[server]).not.toContain(ScopeName.ViewAuditEvents);
      } else {
        expect(MCP_SERVER_OAUTH_SCOPES[server]).toContain(ScopeName.ViewAuditEvents);
      }
    }
  });

  it('grants the DSR server request approval so dsr_cancel sees unassigned requests', () => {
    expect(MCP_SERVER_OAUTH_SCOPES[TranscendMcpServer.Dsr]).toContain(ScopeName.RequestApproval);
  });
});
