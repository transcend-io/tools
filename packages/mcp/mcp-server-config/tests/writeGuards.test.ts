import type { ToolClients } from '@transcend-io/mcp-server-base';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getConfigTools } from '../src/index.js';

const EXPECTED_ORG = 'https://app.transcend.io/organizations/acme';
const OTHER_ORG = 'https://app.transcend.io/organizations/other-org';

let authenticatedOrgUri = EXPECTED_ORG;

const makeRequest = vi.fn(async () => ({ organization: { uri: authenticatedOrgUri } }));

const clients = {
  rest: {} as never,
  graphql: { makeRequest, effectiveAuth: () => ({ type: 'apiKey', apiKey: 'k' }) } as never,
  dashboardUrl: 'https://app.transcend.io',
} satisfies ToolClients;

const tool = (name: string) => getConfigTools(clients).find((t) => t.name === name)!;

beforeEach(() => {
  makeRequest.mockClear();
  authenticatedOrgUri = EXPECTED_ORG;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('MCP write guards', () => {
  it('refuses config_push in read-only mode before reading any file', async () => {
    vi.stubEnv('TRANSCEND_MCP_READ_ONLY', 'true');

    await expect(
      tool('config_push').handler({ filePath: '/tmp/transcend.yml' } as never),
    ).rejects.toThrow(/config_push.*TRANSCEND_MCP_READ_ONLY is true, so this server is read-only/);
    expect(makeRequest).not.toHaveBeenCalled();
  });

  it('refuses config_pull in read-only mode', async () => {
    vi.stubEnv('TRANSCEND_MCP_READ_ONLY', 'true');

    await expect(
      tool('config_pull').handler({ filePath: '/tmp/transcend.yml' } as never),
    ).rejects.toThrow(/config_pull.*read-only/);
  });

  it('still runs read tools in read-only mode', async () => {
    vi.stubEnv('TRANSCEND_MCP_READ_ONLY', 'true');

    const result = (await tool('config_get_schema').handler({} as never)) as {
      success: boolean;
    };

    expect(result.success).toBe(true);
  });

  it('refuses config_push when the authenticated organization does not match the pin', async () => {
    vi.stubEnv('TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI', EXPECTED_ORG);
    authenticatedOrgUri = OTHER_ORG;

    await expect(
      tool('config_push').handler({ filePath: '/tmp/transcend.yml' } as never),
    ).rejects.toThrow(
      /authenticated organization is "https:\/\/app\.transcend\.io\/organizations\/other-org"/,
    );
    expect(makeRequest).toHaveBeenCalledTimes(1);
  });

  it('lets config_push past the guard when the authenticated organization matches the pin', async () => {
    vi.stubEnv('TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI', EXPECTED_ORG);

    // The guard passes, then the handler fails on the missing file. That
    // failure proves the write was allowed through.
    await expect(
      tool('config_push').handler({ filePath: '/tmp/mcp-write-guard-missing.yml' } as never),
    ).rejects.toThrow(/Could not read/);
    expect(makeRequest).toHaveBeenCalledTimes(1);
  });
});
