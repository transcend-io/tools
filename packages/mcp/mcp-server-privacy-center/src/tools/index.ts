import {
  createGetAuditTransactionTool,
  createListAuditEventsExecutor,
  createListAuditEventsTool,
  type AuditEventsToolDeps,
  type ToolDefinition,
  type ToolClients,
} from '@transcend-io/mcp-server-base';
import { AuditTrailProductScopeId } from '@transcend-io/privacy-types';

import { createPrivacyCenterGetTool } from './privacy_center_get.js';
import { createPrivacyCenterListIntlMessagesTool } from './privacy_center_list_intl_messages.js';
import { createPrivacyCenterListPoliciesTool } from './privacy_center_list_policies.js';
import { createPrivacyCenterWriteTool } from './privacy_center_write.js';
import { createPrivacyCenterWriteIntlMessagesTool } from './privacy_center_write_intl_messages.js';
import { createPrivacyCenterWritePoliciesTool } from './privacy_center_write_policies.js';

export function getPrivacyCenterTools(clients: ToolClients): ToolDefinition[] {
  const auditEventsDeps: AuditEventsToolDeps = {
    listAuditEvents: createListAuditEventsExecutor(clients.graphql),
    dashboardUrl: clients.dashboardUrl,
  };
  return [
    createPrivacyCenterGetTool(clients),
    createPrivacyCenterWriteTool(clients),
    createPrivacyCenterListIntlMessagesTool(clients),
    createPrivacyCenterWriteIntlMessagesTool(clients),
    createPrivacyCenterListPoliciesTool(clients),
    createPrivacyCenterWritePoliciesTool(clients),
    createListAuditEventsTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.PrivacyCenter,
    }),
    createGetAuditTransactionTool(auditEventsDeps, {
      productScope: AuditTrailProductScopeId.PrivacyCenter,
    }),
  ];
}
