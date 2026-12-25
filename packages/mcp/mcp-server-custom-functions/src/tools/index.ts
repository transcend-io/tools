import {
  createGetAuditTransactionTool,
  createListAuditEventsExecutor,
  createListAuditEventsTool,
  type AuditEventsToolDeps,
  type ToolDefinition,
  type ToolClients,
} from '@transcend-io/mcp-server-base';
import { AuditTrailProductScopeId } from '@transcend-io/privacy-types';

import { createCustomFunctionsGetCodeTool } from './custom_functions_get_code.js';
import { createCustomFunctionsListTool } from './custom_functions_list.js';
import { createCustomFunctionsPromoteVersionTool } from './custom_functions_promote_version.js';
import { createCustomFunctionsTestRunTool } from './custom_functions_test_run.js';
import { createCustomFunctionsUpsertTool } from './custom_functions_upsert.js';

export function getCustomFunctionsTools(clients: ToolClients): ToolDefinition[] {
  const auditEventsDeps: AuditEventsToolDeps = {
    listAuditEvents: createListAuditEventsExecutor(clients.graphql),
    dashboardUrl: clients.dashboardUrl,
  };
  return [
    createCustomFunctionsUpsertTool(clients),
    createCustomFunctionsListTool(clients),
    createCustomFunctionsGetCodeTool(clients),
    createCustomFunctionsPromoteVersionTool(clients),
    createCustomFunctionsTestRunTool(clients),
    createListAuditEventsTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.DeveloperTools,
    }),
    createGetAuditTransactionTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.DeveloperTools,
    }),
  ];
}
