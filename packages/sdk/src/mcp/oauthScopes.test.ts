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

  it('grants the DSR server request approval so dsr_cancel sees unassigned requests', () => {
    expect(MCP_SERVER_OAUTH_SCOPES[TranscendMcpServer.Dsr]).toContain(ScopeName.RequestApproval);
  });

  it('grants the discovery server LLM classification so its classify and NER tools reach multi-tenant Sombra', () => {
    expect(MCP_SERVER_OAUTH_SCOPES[TranscendMcpServer.Discovery]).toContain(
      ScopeName.ExecuteLLMClassification,
    );
  });
});
