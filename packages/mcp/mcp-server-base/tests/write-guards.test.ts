import { describe, expect, it, vi } from 'vitest';

import { McpClientCapability } from '../src/capabilities/types.js';
import type { TranscendGraphQLBase } from '../src/clients/graphql/base.js';
import { defineToolWithCapabilities } from '../src/tools/define-tool-with-capabilities.js';
import { defineTool, type ToolDefinition } from '../src/tools/types.js';
import {
  assertWriteAllowed,
  expectedOrganizationUri,
  isWriteTool,
  readOnlyModeEnabled,
  resolveAuthenticatedOrganizationUri,
  withWriteGuard,
} from '../src/tools/write-guards.js';
import { z } from '../src/validation/index.js';

const EXPECTED_ORG = 'https://app.transcend.io/organizations/acme';

function makeWriteTool(handler: ToolDefinition['handler'] = vi.fn(async () => ({ ok: true }))) {
  return defineTool({
    name: 'fake_write',
    description: 'Fake write tool for guard tests',
    category: 'test',
    readOnly: false,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    zodSchema: z.object({}),
    handler,
  });
}

function makeReadTool(handler: ToolDefinition['handler'] = vi.fn(async () => ({ ok: true }))) {
  return defineTool({
    name: 'fake_read',
    description: 'Fake read tool for guard tests',
    category: 'test',
    readOnly: true,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    zodSchema: z.object({}),
    handler,
  });
}

describe('readOnlyModeEnabled', () => {
  it('is on only for true or 1', () => {
    expect(readOnlyModeEnabled({ TRANSCEND_MCP_READ_ONLY: 'true' })).toBe(true);
    expect(readOnlyModeEnabled({ TRANSCEND_MCP_READ_ONLY: 'TRUE' })).toBe(true);
    expect(readOnlyModeEnabled({ TRANSCEND_MCP_READ_ONLY: '1' })).toBe(true);
    expect(readOnlyModeEnabled({ TRANSCEND_MCP_READ_ONLY: 'false' })).toBe(false);
    expect(readOnlyModeEnabled({ TRANSCEND_MCP_READ_ONLY: '0' })).toBe(false);
    expect(readOnlyModeEnabled({ TRANSCEND_MCP_READ_ONLY: '' })).toBe(false);
    expect(readOnlyModeEnabled({})).toBe(false);
  });
});

describe('expectedOrganizationUri', () => {
  it('trims the pin and treats blank as unset', () => {
    expect(
      expectedOrganizationUri({ TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: ` ${EXPECTED_ORG} ` }),
    ).toBe(EXPECTED_ORG);
    expect(expectedOrganizationUri({ TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: '  ' })).toBe(
      undefined,
    );
    expect(expectedOrganizationUri({})).toBe(undefined);
  });
});

describe('isWriteTool', () => {
  it('treats either write signal as a write', () => {
    expect(isWriteTool(makeWriteTool())).toBe(true);
    expect(isWriteTool(makeReadTool())).toBe(false);

    const misannotated = {
      ...makeReadTool(),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    };
    expect(isWriteTool(misannotated)).toBe(true);
  });
});

describe('assertWriteAllowed', () => {
  it('allows writes when neither guard env var is set', async () => {
    await expect(assertWriteAllowed('fake_write', { env: {} })).resolves.toBeUndefined();
  });

  it('refuses writes in read-only mode without resolving the organization', async () => {
    const resolveOrganizationUri = vi.fn(async () => EXPECTED_ORG);
    await expect(
      assertWriteAllowed('fake_write', {
        env: {
          TRANSCEND_MCP_READ_ONLY: 'true',
          TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG,
        },
        resolveOrganizationUri,
      }),
    ).rejects.toThrow(/TRANSCEND_MCP_READ_ONLY is true, so this server is read-only/);
    expect(resolveOrganizationUri).not.toHaveBeenCalled();
  });

  it('allows a write when the authenticated organization matches the pin', async () => {
    await expect(
      assertWriteAllowed('fake_write', {
        env: { TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG },
        resolveOrganizationUri: async () => EXPECTED_ORG,
      }),
    ).resolves.toBeUndefined();
  });

  it('refuses a write when the authenticated organization does not match the pin', async () => {
    await expect(
      assertWriteAllowed('fake_write', {
        env: { TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG },
        resolveOrganizationUri: async () => 'https://app.transcend.io/organizations/other',
      }),
    ).rejects.toThrow(
      /authenticated organization is "https:\/\/app\.transcend\.io\/organizations\/other" but TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI is "https:\/\/app\.transcend\.io\/organizations\/acme"/,
    );
  });

  it('refuses a write when the pin is set but no organization URI resolves', async () => {
    await expect(
      assertWriteAllowed('fake_write', {
        env: { TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG },
        resolveOrganizationUri: async () => undefined,
      }),
    ).rejects.toThrow(/the authenticated organization has no URI/);
  });

  it('refuses a write when resolving the organization fails', async () => {
    await expect(
      assertWriteAllowed('fake_write', {
        env: { TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG },
        resolveOrganizationUri: async () => {
          throw new Error('network down');
        },
      }),
    ).rejects.toThrow(/could not resolve the authenticated organization \(network down\)/);
  });

  it('refuses a write when the pin is set and no resolver is available', async () => {
    await expect(
      assertWriteAllowed('fake_write', {
        env: { TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG },
      }),
    ).rejects.toThrow(/no way to resolve the authenticated organization was provided/);
  });
});

describe('resolveAuthenticatedOrganizationUri', () => {
  it('returns the trimmed organization URI from the organization query', async () => {
    const makeRequest = vi.fn(async () => ({
      organization: { uri: ` ${EXPECTED_ORG} ` },
    }));
    const graphql = { makeRequest } as unknown as TranscendGraphQLBase;

    await expect(resolveAuthenticatedOrganizationUri(graphql)).resolves.toBe(EXPECTED_ORG);
    expect(makeRequest).toHaveBeenCalledWith(expect.stringContaining('organization'));
    expect(makeRequest).toHaveBeenCalledWith(expect.stringContaining('uri'));
  });

  it('returns undefined when the response has no organization URI', async () => {
    const graphql = {
      makeRequest: vi.fn(async () => ({ organization: null })),
    } as unknown as TranscendGraphQLBase;

    await expect(resolveAuthenticatedOrganizationUri(graphql)).resolves.toBeUndefined();
  });
});

describe('withWriteGuard', () => {
  it('refuses a write tool in read-only mode before its handler runs', async () => {
    const handler = vi.fn(async () => ({ ok: true }));
    const tool = withWriteGuard(makeWriteTool(handler), {
      env: { TRANSCEND_MCP_READ_ONLY: 'true' },
    });

    await expect(tool.handler({})).rejects.toThrow(/read-only/);
    expect(handler).not.toHaveBeenCalled();
  });

  it('runs a write tool when the authenticated organization matches the pin', async () => {
    const handler = vi.fn(async () => ({ ok: true }));
    const tool = withWriteGuard(makeWriteTool(handler), {
      env: { TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG },
      resolveOrganizationUri: async () => EXPECTED_ORG,
    });

    await expect(tool.handler({})).resolves.toEqual({ ok: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('refuses a write tool when the authenticated organization does not match the pin', async () => {
    const handler = vi.fn(async () => ({ ok: true }));
    const tool = withWriteGuard(makeWriteTool(handler), {
      env: { TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG },
      resolveOrganizationUri: async () => 'https://app.transcend.io/organizations/other',
    });

    await expect(tool.handler({})).rejects.toThrow(/does not match|authenticated organization is/);
    expect(handler).not.toHaveBeenCalled();
  });

  it('lets a read tool run in read-only mode without resolving the organization', async () => {
    const handler = vi.fn(async () => ({ ok: true }));
    const resolveOrganizationUri = vi.fn(async () => 'https://app.transcend.io/organizations/x');
    const tool = withWriteGuard(makeReadTool(handler), {
      env: {
        TRANSCEND_MCP_READ_ONLY: 'true',
        TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI: EXPECTED_ORG,
      },
      resolveOrganizationUri,
    });

    await expect(tool.handler({})).resolves.toEqual({ ok: true });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(resolveOrganizationUri).not.toHaveBeenCalled();
  });

  it('guards capability variant handlers of a write tool', async () => {
    const variantHandler = vi.fn(async () => ({ ok: 'elicited' }));
    const tool = withWriteGuard(
      defineToolWithCapabilities({
        name: 'fake_capability_write',
        description: 'Fake capability-aware write tool for guard tests',
        category: 'test',
        readOnly: false,
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        zodSchema: z.object({}),
        handler: async () => ({ ok: 'baseline' }),
        variants: {
          [McpClientCapability.Elicitation]: {
            elicitSchema: {
              type: 'object',
              properties: { note: { type: 'string', description: 'A note to include' } },
            },
            elicitMessage: 'Confirm the write',
            handler: variantHandler,
          },
        },
      }),
      { env: { TRANSCEND_MCP_READ_ONLY: 'true' } },
    );

    const guarded = tool as typeof tool & {
      variants: {
        [McpClientCapability.Elicitation]?: { handler: (args: never) => Promise<unknown> };
      };
    };
    await expect(
      guarded.variants[McpClientCapability.Elicitation]!.handler({} as never),
    ).rejects.toThrow(/read-only/);
    expect(variantHandler).not.toHaveBeenCalled();
  });
});
