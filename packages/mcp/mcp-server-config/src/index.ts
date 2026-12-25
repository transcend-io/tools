import {
  applyWriteGuards,
  createGetAuditTransactionTool,
  createListAuditEventsExecutor,
  createListAuditEventsTool,
  type AuditEventsToolDeps,
  type ToolClients,
  type ToolDefinition,
} from '@transcend-io/mcp-server-base';

import { createConfigDiffTool } from './tools/config_diff.js';
import { createConfigGetSchemaTool } from './tools/config_get_schema.js';
import { createConfigPreviewPushTool } from './tools/config_preview_push.js';
import { createConfigPullTool } from './tools/config_pull.js';
import { createConfigPushTool } from './tools/config_push.js';

export function getConfigTools(clients: ToolClients): ToolDefinition[] {
  const auditEventsDeps: AuditEventsToolDeps = {
    listAuditEvents: createListAuditEventsExecutor(clients.graphql),
    dashboardUrl: clients.dashboardUrl,
  };
  const tools = [
    createConfigPullTool(clients),
    createConfigDiffTool(clients),
    createConfigPushTool(clients),
    createConfigPreviewPushTool(clients),
    createConfigGetSchemaTool(clients),
    createListAuditEventsTool(auditEventsDeps),
    createGetAuditTransactionTool(auditEventsDeps),
  ];
  // TRANSCEND_MCP_READ_ONLY and TRANSCEND_MCP_EXPECTED_ORGANIZATION_URI gate
  // the write tools (config_pull, config_push) before their handlers run.
  return applyWriteGuards(tools, { graphql: clients.graphql });
}

export { ConfigGetSchemaSchema, type ConfigGetSchemaInput } from './tools/config_get_schema.js';
export { ConfigDiffSchema, type ConfigDiffInput } from './tools/config_diff.js';
export { ConfigPullSchema, type ConfigPullInput } from './tools/config_pull.js';
export {
  ConfigPreviewPushSchema,
  type ConfigPreviewPushInput,
} from './tools/config_preview_push.js';
export { ConfigPushSchema, type ConfigPushInput } from './tools/config_push.js';

export {
  oauthScopesForConfigAllowlist,
  parseConfigResourceAllowlistFromEnv,
} from './helpers/configResourceAllowlist.js';
