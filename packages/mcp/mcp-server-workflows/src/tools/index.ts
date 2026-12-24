import {
  createGetAuditTransactionTool,
  createListAuditEventsExecutor,
  createListAuditEventsTool,
  type AuditEventsToolDeps,
  type ToolDefinition,
  type ToolClients,
} from '@transcend-io/mcp-server-base';
import { AuditTrailProductScopeId } from '@transcend-io/privacy-types';

import { createWorkflowsListTool } from './workflows_list.js';
import { createWorkflowsListEmailTemplatesTool } from './workflows_list_email_templates.js';
import { createWorkflowsUpdateConfigTool } from './workflows_update_config.js';
import { createWorkflowsWriteConfigsTool } from './workflows_write_configs.js';
import { createWorkflowsWriteEmailTemplatesTool } from './workflows_write_email_templates.js';

export function getWorkflowTools(clients: ToolClients): ToolDefinition[] {
  const auditEventsDeps: AuditEventsToolDeps = {
    listAuditEvents: createListAuditEventsExecutor(clients.graphql),
    dashboardUrl: clients.dashboardUrl,
  };
  return [
    createWorkflowsListTool(clients),
    createWorkflowsUpdateConfigTool(clients),
    createWorkflowsListEmailTemplatesTool(clients),
    createWorkflowsWriteEmailTemplatesTool(clients),
    createWorkflowsWriteConfigsTool(clients),
    createListAuditEventsTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.DsrWorkflows,
    }),
    createGetAuditTransactionTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.DsrWorkflows,
    }),
  ];
}
