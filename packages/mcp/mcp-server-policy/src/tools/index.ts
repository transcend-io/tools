import {
  createGetAuditTransactionTool,
  createListAuditEventsExecutor,
  createListAuditEventsTool,
  type AuditEventsToolDeps,
  type ToolClients,
  type ToolDefinition,
} from '@transcend-io/mcp-server-base';
import { AuditTrailProductScopeId } from '@transcend-io/privacy-types';

import { type PolicyToolClients } from '../helpers/policyContext.js';
import { createPolicyGetTemplatesTool } from './policy_get_templates.js';
import { createPolicyListBundlesTool } from './policy_list_bundles.js';
import { createPolicyPublishTool } from './policy_publish.js';
import { createPolicySetLiveTool } from './policy_set_live.js';

export function getPolicyTools(clients: ToolClients | PolicyToolClients): ToolDefinition[] {
  const policyClients = clients as PolicyToolClients;
  const auditEventsDeps: AuditEventsToolDeps = {
    listAuditEvents: createListAuditEventsExecutor(policyClients.graphql),
    dashboardUrl: policyClients.dashboardUrl,
  };
  return [
    createPolicyGetTemplatesTool(policyClients),
    createPolicyListBundlesTool(policyClients),
    createPolicyPublishTool(policyClients),
    createPolicySetLiveTool(policyClients),
    createListAuditEventsTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.PrivacyCenter,
    }),
    createGetAuditTransactionTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.PrivacyCenter,
    }),
  ];
}
