import { z } from 'zod';

import { defineTool } from '../types.js';
import {
  buildAuditTrailDashboardUrl,
  GET_PER_VALUE_CAP_CHARS,
  MAX_AUDIT_RESPONSE_CHARS,
  shapeAuditTransactionEvent,
  UNTRUSTED_AUDIT_DATA_WARNING,
} from './auditEvents.js';
import type { AuditEventsToolDeps, AuditEventsToolOptions } from './types.js';

export const GetAuditTransactionSchema = z.object({
  transactionUuid: z
    .string()
    .uuid()
    .describe('Transaction UUID to fetch, from an admin_list_audit_events transactionUuid.'),
});

export type GetAuditTransactionInput = z.infer<typeof GetAuditTransactionSchema>;

export function createGetAuditTransactionTool(
  deps: AuditEventsToolDeps,
  options?: AuditEventsToolOptions,
) {
  const productScope = options?.productScope;
  return defineTool({
    name: 'admin_get_audit_transaction',
    description:
      'Get one audit transaction by UUID with full before/after state. ' +
      `Warning: ${UNTRUSTED_AUDIT_DATA_WARNING} ` +
      'Use custom_functions_get_code for code content.' +
      (productScope
        ? ` This server only returns ${productScope} events from the transaction.`
        : ''),
    category: 'Admin',
    readOnly: true,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    requireSombra: false,
    zodSchema: GetAuditTransactionSchema,
    handler: async ({ transactionUuid }) => {
      const filterBy: Record<string, unknown> = {
        transactionUuids: [transactionUuid],
        ...(productScope ? { productScopes: [productScope] } : {}),
      };
      const dashboardUrl = buildAuditTrailDashboardUrl({
        dashboardUrl: deps.dashboardUrl,
        product: productScope,
        filterBy,
      });
      const result = await deps.listAuditEvents({
        first: 100,
        filterBy,
      });
      if (result.nodes.length === 0) {
        return {
          untrustedDataWarning: UNTRUSTED_AUDIT_DATA_WARNING,
          transactionUuid,
          events: [],
          dashboardUrl,
          truncatedResponse: false,
        };
      }
      const events = result.nodes.map((node) =>
        shapeAuditTransactionEvent(node, GET_PER_VALUE_CAP_CHARS),
      );
      const keptEvents: typeof events = [];
      let truncatedResponse = false;
      let serializedChars = 2;
      for (const event of events) {
        const serialized = JSON.stringify(event).length;
        if (keptEvents.length > 0 && serializedChars + serialized > MAX_AUDIT_RESPONSE_CHARS) {
          truncatedResponse = true;
          break;
        }
        keptEvents.push(event);
        serializedChars += serialized + 1;
      }
      if (serializedChars > MAX_AUDIT_RESPONSE_CHARS) {
        truncatedResponse = true;
      }
      return {
        untrustedDataWarning: UNTRUSTED_AUDIT_DATA_WARNING,
        transactionUuid,
        events: keptEvents,
        dashboardUrl,
        truncatedResponse,
      };
    },
  });
}
