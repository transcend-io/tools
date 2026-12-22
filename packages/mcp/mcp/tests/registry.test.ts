import { getAdminTools } from '@transcend-io/mcp-server-admin';
import { getAssessmentTools } from '@transcend-io/mcp-server-assessment';
import {
  isVisibleToModel,
  TranscendRestClient,
  type AuthCredentials,
  type ToolClients,
} from '@transcend-io/mcp-server-base';
import { getConfigTools } from '@transcend-io/mcp-server-config';
import { getConsentTools } from '@transcend-io/mcp-server-consent';
import { getCustomFunctionsTools } from '@transcend-io/mcp-server-custom-functions';
import { getDiscoveryTools } from '@transcend-io/mcp-server-discovery';
import { getDocsTools } from '@transcend-io/mcp-server-docs';
import { getDSRTools } from '@transcend-io/mcp-server-dsr';
import { getInventoryTools } from '@transcend-io/mcp-server-inventory';
import { getPreferenceTools } from '@transcend-io/mcp-server-preferences';
import { getPrivacyCenterTools } from '@transcend-io/mcp-server-privacy-center';
import { getWorkflowTools } from '@transcend-io/mcp-server-workflows';
import { TranscendMcpServer } from '@transcend-io/sdk';
import { describe, it, expect, vi } from 'vitest';

import { TranscendGraphQLClient } from '../src/graphql-client.js';
import type { McpServerAllowlist } from '../src/mcp-server-allowlist.js';
import { ToolRegistry } from '../src/registry.js';
import { EXPECTED_UMBRELLA_TOOL_COUNT } from './umbrella-tool-count.js';

const TEST_AUTH: AuthCredentials = { type: 'apiKey', apiKey: 'test-key' };

const stubFn = () => vi.fn();

const mockClients: ToolClients = {
  rest: new Proxy({} as ToolClients['rest'], { get: stubFn }),
  graphql: new Proxy({} as ToolClients['graphql'], { get: stubFn }),
  dashboardUrl: 'https://app.transcend.io',
};

const allTools = [
  ...getDSRTools(mockClients),
  ...getConsentTools(mockClients),
  ...getCustomFunctionsTools(mockClients),
  ...getPreferenceTools(mockClients),
  ...getInventoryTools(mockClients),
  ...getDiscoveryTools(mockClients),
  ...getDocsTools(mockClients),
  ...getAssessmentTools(mockClients),
  ...getWorkflowTools(mockClients),
  ...getPrivacyCenterTools(mockClients),
  ...getAdminTools(mockClients),
  ...getConfigTools(mockClients),
];

describe('ToolRegistry', () => {
  it('has no duplicate tool names across domains', () => {
    // Audit event tools are defined in every domain server by design; the
    // registry dedupes them to the Admin variant (see the dedupe test below).
    const names = allTools
      .map((t) => t.name)
      .filter((n) => n !== 'admin_list_audit_events' && n !== 'admin_get_audit_transaction');
    const unique = new Set(names);
    const duplicates = names.filter((n, i) => names.indexOf(n) !== i);
    expect(duplicates, `Duplicate tool names found: ${duplicates.join(', ')}`).toEqual([]);
    expect(unique.size).toBe(names.length);
  });

  // A `cursor` param is only honest where the underlying API threads it through to a real
  // endCursor. Everywhere else it was silently dropped, so callers paged forever on page one.
  it('only exposes cursor on the tools whose API actually pages by cursor', () => {
    const withCursor = [
      ...new Set(
        allTools
          .filter(
            (tool) => 'cursor' in (tool.zodSchema as { shape: Record<string, unknown> }).shape,
          )
          .map((tool) => tool.name),
      ),
    ].sort();

    expect(withCursor).toEqual(['admin_list_audit_events', 'dsr_list', 'preferences_query']);
  });

  it('ToolRegistry registers all tools with correct count', () => {
    const rest = new TranscendRestClient(TEST_AUTH, 'http://localhost:0');
    const graphql = new TranscendGraphQLClient(TEST_AUTH, 'http://localhost:0');
    const registry = new ToolRegistry({
      rest,
      graphql,
      dashboardUrl: 'https://app.transcend.io',
      transcendApiUrl: 'http://localhost:0',
      auth: TEST_AUTH,
    });

    // Experimental tools are defined but omitted from registration unless
    // TRANSCEND_MCP_EXPERIMENTAL=1 (unset in this test).
    const experimental = allTools.filter((tool) => tool.experimental).length;
    const expectedRegistered = EXPECTED_UMBRELLA_TOOL_COUNT - experimental;
    expect(registry.getToolCount()).toBe(expectedRegistered);

    // Registering a tool and describing it to an embedder differ: gated tools and
    // tools with visibility omitting `model` stay callable but are withheld from the list.
    const hidden = registry.getAllTools().filter((tool) => !isVisibleToModel(tool)).length;
    const gated = registry.getAllTools().filter((tool) => tool.confirmation).length;
    expect(registry.getToolList()).toHaveLength(expectedRegistered - gated - hidden);
  });

  it('registers audit event tools exactly once, as the admin no-default variant', () => {
    const rest = new TranscendRestClient(TEST_AUTH, 'http://localhost:0');
    const graphql = new TranscendGraphQLClient(TEST_AUTH, 'http://localhost:0');
    const registry = new ToolRegistry({
      rest,
      graphql,
      dashboardUrl: 'https://app.transcend.io',
      transcendApiUrl: 'http://localhost:0',
      auth: TEST_AUTH,
    });

    const auditTools = registry
      .getAllTools()
      .filter(
        (tool) =>
          tool.name === 'admin_list_audit_events' || tool.name === 'admin_get_audit_transaction',
      );
    expect(auditTools.map((tool) => tool.name).sort()).toEqual([
      'admin_get_audit_transaction',
      'admin_list_audit_events',
    ]);
    // The Admin variant carries no product-default sentence; every other
    // server's copy does. Its absence proves the Admin tool won dedupe.
    expect(registry.getTool('admin_list_audit_events')!.description).not.toContain(
      'Pass product to search other products',
    );
  });

  it('getToolList returns well-formed tool descriptors', () => {
    const rest = new TranscendRestClient(TEST_AUTH, 'http://localhost:0');
    const graphql = new TranscendGraphQLClient(TEST_AUTH, 'http://localhost:0');
    const registry = new ToolRegistry({
      rest,
      graphql,
      dashboardUrl: 'https://app.transcend.io',
      transcendApiUrl: 'http://localhost:0',
      auth: TEST_AUTH,
    });

    for (const tool of registry.getToolList()) {
      expect(tool.name).toBeTruthy();
      expect(tool.description).toBeTruthy();
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.annotations).toBeDefined();
    }
  });

  it('getTool returns undefined for unknown tools', () => {
    const rest = new TranscendRestClient(TEST_AUTH, 'http://localhost:0');
    const graphql = new TranscendGraphQLClient(TEST_AUTH, 'http://localhost:0');
    const registry = new ToolRegistry({
      rest,
      graphql,
      dashboardUrl: 'https://app.transcend.io',
      transcendApiUrl: 'http://localhost:0',
      auth: TEST_AUTH,
    });

    expect(registry.getTool('nonexistent_tool')).toBeUndefined();
  });

  it('registers only allowlisted domains', () => {
    const allowlist: McpServerAllowlist = new Set([
      TranscendMcpServer.Config,
      TranscendMcpServer.Consent,
    ]);
    const rest = new TranscendRestClient(TEST_AUTH, 'http://localhost:0');
    const graphql = new TranscendGraphQLClient(TEST_AUTH, 'http://localhost:0');
    const registry = new ToolRegistry(
      {
        rest,
        graphql,
        dashboardUrl: 'https://app.transcend.io',
        transcendApiUrl: 'http://localhost:0',
        auth: TEST_AUTH,
      },
      allowlist,
    );

    expect(registry.getTool('config_pull')).toBeDefined();
    expect(registry.getTool('consent_write_sites')).toBeDefined();
    expect(registry.getTool('docs_list')).toBeUndefined();
    expect(registry.getTool('dsr_list')).toBeUndefined();
  });

  it('executeTool throws for unknown tools', async () => {
    const rest = new TranscendRestClient(TEST_AUTH, 'http://localhost:0');
    const graphql = new TranscendGraphQLClient(TEST_AUTH, 'http://localhost:0');
    const registry = new ToolRegistry({
      rest,
      graphql,
      dashboardUrl: 'https://app.transcend.io',
      transcendApiUrl: 'http://localhost:0',
      auth: TEST_AUTH,
    });

    await expect(registry.executeTool('nonexistent_tool', {})).rejects.toThrow('Unknown tool');
  });
});
