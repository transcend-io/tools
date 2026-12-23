import {
  createGetAuditTransactionTool,
  createListAuditEventsExecutor,
  createListAuditEventsTool,
  type AuditEventsToolDeps,
  type ToolDefinition,
  type ToolClients,
} from '@transcend-io/mcp-server-base';
import { AuditTrailProductScopeId } from '@transcend-io/privacy-types';

import { createDiscoveryClassifyTextTool } from './discovery_classify_text.js';
import { createDiscoveryListPluginsTool } from './discovery_list_plugins.js';
import { createDiscoveryListResultsTool } from './discovery_list_results.js';
import { createDiscoveryListScansTool } from './discovery_list_scans.js';
import { createDiscoveryNerExtractTool } from './discovery_ner_extract.js';
import { createDiscoveryWriteResultsTool } from './discovery_write_results.js';

export function getDiscoveryTools(clients: ToolClients): ToolDefinition[] {
  const auditEventsDeps: AuditEventsToolDeps = {
    listAuditEvents: createListAuditEventsExecutor(clients.graphql),
    dashboardUrl: clients.dashboardUrl,
  };
  return [
    createDiscoveryClassifyTextTool(clients),
    createDiscoveryNerExtractTool(clients),
    createDiscoveryListScansTool(clients),
    createDiscoveryListPluginsTool(clients),
    createDiscoveryListResultsTool(clients),
    createDiscoveryWriteResultsTool(clients),
    createListAuditEventsTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.DataInventory,
    }),
    createGetAuditTransactionTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.DataInventory,
    }),
  ];
}
