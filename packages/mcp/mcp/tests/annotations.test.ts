import { getAdminTools } from '@transcend-io/mcp-server-admin';
import { getAssessmentTools } from '@transcend-io/mcp-server-assessment';
import type { ToolClients } from '@transcend-io/mcp-server-base';
import { getConfigTools } from '@transcend-io/mcp-server-config';
import { getConsentTools } from '@transcend-io/mcp-server-consent';
import { getCustomFunctionsTools } from '@transcend-io/mcp-server-custom-functions';
import { getDiscoveryTools } from '@transcend-io/mcp-server-discovery';
import { getDocsTools } from '@transcend-io/mcp-server-docs';
import { getDSRTools } from '@transcend-io/mcp-server-dsr';
import { getInventoryTools } from '@transcend-io/mcp-server-inventory';
import { getPolicyTools } from '@transcend-io/mcp-server-policy';
import { getPreferenceTools } from '@transcend-io/mcp-server-preferences';
import { getPrivacyCenterTools } from '@transcend-io/mcp-server-privacy-center';
import { getWorkflowTools } from '@transcend-io/mcp-server-workflows';
import { describe, it, expect, vi } from 'vitest';

import { EXPECTED_UMBRELLA_TOOL_COUNT } from './umbrella-tool-count.js';

const stubFn = () => vi.fn();

const mockClients: ToolClients = {
  rest: new Proxy({} as ToolClients['rest'], { get: stubFn }),
  graphql: new Proxy({} as ToolClients['graphql'], { get: stubFn }),
  dashboardUrl: 'https://app.transcend.io',
  transcendApiUrl: 'https://api.transcend.io',
  auth: { type: 'apiKey', apiKey: 'test-key' },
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
  ...getWorkflowTools(mockClients as never),
  ...getPolicyTools(mockClients as never),
  ...getPrivacyCenterTools(mockClients),
  ...getAdminTools(mockClients),
  ...getConfigTools(mockClients),
];

const toolByName = (name: string) => allTools.find((t) => t.name === name)!;

describe('MCP Tool Annotations', () => {
  it('defines all umbrella tools across domain packages', () => {
    // Audit event tools are defined once per domain server by design, so
    // count unique names: the umbrella registry serves each name once.
    expect(new Set(allTools.map((tool) => tool.name)).size).toBe(EXPECTED_UMBRELLA_TOOL_COUNT);
  });

  it('every tool has annotations with readOnlyHint, destructiveHint, and idempotentHint', () => {
    for (const tool of allTools) {
      expect(tool.annotations, `${tool.name} missing annotations`).toBeDefined();
      expect(
        typeof tool.annotations.readOnlyHint,
        `${tool.name}.readOnlyHint should be boolean`,
      ).toBe('boolean');
      expect(
        typeof tool.annotations.destructiveHint,
        `${tool.name}.destructiveHint should be boolean`,
      ).toBe('boolean');
      expect(
        typeof tool.annotations.idempotentHint,
        `${tool.name}.idempotentHint should be boolean`,
      ).toBe('boolean');
    }
  });

  it('every tool declares an explicit boolean openWorldHint', () => {
    for (const tool of allTools) {
      expect(
        typeof tool.annotations.openWorldHint,
        `${tool.name}.openWorldHint should be boolean`,
      ).toBe('boolean');
    }
  });

  // Exact so a tool cannot start reaching outside the org's own data without review.
  it('exactly the expected tools are open-world', () => {
    const actual = allTools
      .filter((t) => t.annotations.openWorldHint)
      .map((t) => t.name)
      .sort();
    expect(actual).toEqual(
      [
        'assessments_prefill',
        'assessments_update_assignees',
        'custom_functions_test_run',
        'docs_faq_search',
        'docs_fetch',
        'docs_integration_lookup',
        'docs_list',
        'dsr_cancel',
        'dsr_enrich_identifiers',
        'dsr_submit',
      ].sort(),
    );
  });

  it('readOnlyHint matches the readOnly field on every tool', () => {
    for (const tool of allTools) {
      expect(
        tool.annotations.readOnlyHint,
        `${tool.name}: readOnlyHint should match readOnly`,
      ).toBe(tool.readOnly);
    }
  });

  describe('read-only tools have correct annotations', () => {
    const readOnlyTools = allTools.filter((t) => t.readOnly);

    it('all read-only tools are non-destructive and idempotent', () => {
      for (const tool of readOnlyTools) {
        expect(tool.annotations.destructiveHint, `${tool.name}`).toBe(false);
        expect(tool.annotations.idempotentHint, `${tool.name}`).toBe(true);
      }
    });
  });

  describe('destructive tools are annotated correctly', () => {
    const expectedDestructive = [
      'privacy_center_write',
      'assessments_submit_response',
      'config_push',
      'consent_bulk_triage',
      'consent_delete_cookies',
      'consent_delete_data_flows',
      'consent_deploy_bundle',
      'consent_update_cookies',
      'consent_update_data_flows',
      'custom_functions_promote_version',
      'dsr_cancel',
      'dsr_enrich_identifiers',
      'dsr_submit',
      'policy_set_live',
      'preferences_delete',
      'preferences_delete_identifiers',
      'preferences_update_identifiers',
    ];

    it.each(expectedDestructive)('%s has destructiveHint: true', (name) => {
      const tool = toolByName(name);
      expect(tool.annotations.destructiveHint).toBe(true);
      expect(tool.annotations.readOnlyHint).toBe(false);
    });

    // Exact rather than a lower bound: a tool picking up destructiveHint changes how
    // every host prompts for it, so it should not happen without editing this list.
    it('no other tool is marked destructive', () => {
      const actual = allTools
        .filter((t) => t.annotations.destructiveHint)
        .map((t) => t.name)
        .sort();
      expect(actual).toEqual([...expectedDestructive].sort());
    });

    it('no read-only tool is marked destructive', () => {
      const badTools = allTools.filter(
        (t) => t.annotations.readOnlyHint && t.annotations.destructiveHint,
      );
      expect(badTools.map((t) => t.name)).toEqual([]);
    });
  });

  describe('confirmation-gated tools', () => {
    const expectedGated = [
      'admin_write_teams',
      'config_push',
      'privacy_center_write',
      'consent_deploy_bundle',
      'custom_functions_promote_version',
      'custom_functions_test_run',
      'custom_functions_upsert',
      'dsr_cancel',
      'dsr_enrich_identifiers',
      'dsr_submit',
      'policy_publish',
      'policy_set_live',
      'preferences_append_identifiers',
      'preferences_delete',
      'preferences_delete_identifiers',
      'preferences_update_identifiers',
      'preferences_upsert',
    ];

    const expectedGatedNonDestructive = [
      'admin_write_teams',
      'custom_functions_test_run',
      'custom_functions_upsert',
      'policy_publish',
      'preferences_append_identifiers',
      'preferences_upsert',
    ];

    // Exact in both directions: adding a gate makes a tool refuse on hosts that
    // cannot ask, and dropping one silently un-guards an irreversible action.
    it('exactly the expected tools require confirmation', () => {
      const actual = allTools
        .filter((t) => t.confirmation)
        .map((t) => t.name)
        .sort();
      expect(actual).toEqual([...expectedGated].sort());
    });

    it.each(expectedGated)('%s has a non-empty confirmation hint', (name) => {
      const tool = toolByName(name);
      expect(tool.confirmation?.hint.trim()).not.toBe('');
    });

    it('every gated tool is annotated mutating', () => {
      for (const tool of allTools.filter((t) => t.confirmation)) {
        expect(tool.annotations.readOnlyHint, `${tool.name}`).toBe(false);
      }
    });

    it.each(expectedGatedNonDestructive)(
      '%s is gated without destructiveHint (confirmation and destructiveHint are independent)',
      (name) => {
        const tool = toolByName(name);
        expect(tool.confirmation?.hint.trim()).not.toBe('');
        expect(tool.annotations.destructiveHint).toBe(false);
      },
    );
  });

  describe('idempotent mutative tools are annotated correctly', () => {
    const expectedIdempotentMutative = [
      'admin_write_teams',
      'privacy_center_write',
      'privacy_center_write_intl_messages',
      'privacy_center_write_policies',
      'workflows_update_config',
      'workflows_write_email_templates',
      'workflows_write_configs',
      'preferences_upsert',
      'preferences_update_identifiers',
      'preferences_write_partitions',
      'preferences_write_option_values',
      'preferences_write_workflow_configs',
      'inventory_write_vendor',
      'dsr_write_enrichers',
      'dsr_write_actions',
      'inventory_write_processing_purpose',
      'inventory_update_or_create_data_point',
      'assessments_update',
      'assessments_update_assignees',
      'assessments_answer_question',
      'consent_write_consent_manager',
      'consent_write_purposes',
    ];

    it.each(expectedIdempotentMutative)(
      '%s has idempotentHint: true and readOnlyHint: false',
      (name) => {
        const tool = toolByName(name);
        expect(tool.annotations.idempotentHint).toBe(true);
        expect(tool.annotations.readOnlyHint).toBe(false);
      },
    );
  });
});
