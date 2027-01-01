import type { ToolClients } from '@transcend-io/mcp-server-base';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetAirgapBundleIdCacheForTests } from '../src/resolveAirgapBundleId.js';
import { getConsentTools } from '../src/tools/index.js';

const EXPECTED_ORG = 'https://app.transcend.io/organizations/acme';
const OTHER_ORG = 'https://app.transcend.io/organizations/other-org';

let authenticatedOrgUri = EXPECTED_ORG;

const makeRequest = vi.fn(async (query: string) => {
  if (query.includes('McpOrganizationUri')) {
    return { organization: { uri: authenticatedOrgUri } };
  }
  if (query.includes('consentManager')) {
    return { consentManager: { consentManager: { id: 'bundle-1' } } };
  }
  if (query.includes('purposes')) {
    return { purposes: { nodes: [], totalCount: 0 } };
  }
  return {};
});

const clients = {
  rest: {} as never,
  graphql: { makeRequest } as never,
  dashboardUrl: 'https://app.transcend.io',
} satisfies ToolClients;

const tool = (name: string) => getConsentTools(clients).find((t) => t.name === name)!;

beforeEach(() => {
  makeRequest.mockClear();
  authenticatedOrgUri = EXPECTED_ORG;
  resetAirgapBundleIdCacheForTests();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('MCP write guards', () => {
  it('refuses consent write tools in read-only mode before any GraphQL call', async () => {
    vi.stubEnv('TRANSCEND_MCP_READ_ONLY', 'true');

    await expect(
      tool('consent_update_cookies').handler({ cookies: [{ name: 'sess' }] } as never),
    ).rejects.toThrow(/consent_update_cookies.*TRANSCEND_MCP_READ_ONLY is true/);
    await expect(tool('consent_bulk_triage').handler({ items: [] } as never)).rejects.toThrow(
      /consent_bulk_triage.*read-only/,
    );
    await expect(tool('consent_write_sites').handler({ sites: [] } as never)).rejects.toThrow(
      /consent_write_sites.*read-only/,
    );
    expect(makeRequest).not.toHaveBeenCalled();
  });

  it('still runs read tools in read-only mode', async () => {
    vi.stubEnv('TRANSCEND_MCP_READ_ONLY', 'true');

    const result = (await tool('consent_list_purposes').handler({
      limit: 10,
      offset: 0,
    } as never)) as { success: boolean };

    expect(result.success).toBe(true);
    expect(makeRequest).toHaveBeenCalledTimes(1);
  });

  it('refuses a write when the authenticated organization does not match the pin', async () => {
    vi.stubEnv('TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI', EXPECTED_ORG);
    authenticatedOrgUri = OTHER_ORG;

    await expect(
      tool('consent_update_cookies').handler({ cookies: [{ name: 'sess' }] } as never),
    ).rejects.toThrow(
      new RegExp(
        `authenticated organization is "${OTHER_ORG.replace(/\//g, '\\/')}" but ` +
          `TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI is "${EXPECTED_ORG.replace(/\//g, '\\/')}"`,
      ),
    );
    // Only the organization lookup ran. The cookie update did not.
    expect(makeRequest).toHaveBeenCalledTimes(1);
    expect(makeRequest.mock.calls[0]![0]).toContain('McpOrganizationUri');
  });

  it('runs a write when the authenticated organization matches the pin', async () => {
    vi.stubEnv('TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI', EXPECTED_ORG);

    const result = (await tool('consent_update_cookies').handler({
      cookies: [{ name: 'sess', isJunk: true }],
    } as never)) as { success: boolean; data: { updated: number } };

    expect(result.success).toBe(true);
    expect(result.data.updated).toBe(1);
  });
});
