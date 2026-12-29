import { AuditEventCode, AuditTrailProductScopeId } from '@transcend-io/privacy-types';
import { getValues } from '@transcend-io/type-utils';
import { z } from 'zod';

import { CursorPaginationSchema } from '../../validation/schemas.js';
import { defineTool } from '../types.js';
import {
  buildAuditTrailDashboardUrl,
  defaultAuditWindowStart,
  groupAuditEvents,
  UNTRUSTED_AUDIT_DATA_WARNING,
} from './auditEvents.js';
import type { AuditEventsToolDeps, AuditEventsToolOptions } from './types.js';

export const ListAuditEventsSchema = CursorPaginationSchema.extend({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .default(25)
    .describe(
      'Transactions to return per page (1-100, default 25). The backend paginates by transaction, ' +
        'so a transaction never splits across pages, but one page can hold many events. ' +
        'If truncatedResponse is true, lower limit and retry the same page.',
    ),
  product: z
    .enum(['all', ...getValues(AuditTrailProductScopeId)])
    .optional()
    .describe('Product scope id, or all (scoped servers reject other values).'),
  eventTypes: z
    .array(z.nativeEnum(AuditEventCode))
    .optional()
    .describe('AuditEventCode values to include, e.g. DATA_SILO.'),
  actorUserIds: z.array(z.string()).optional().describe('Only these acting user UUIDs.'),
  actorApiKeyIds: z.array(z.string()).optional().describe('Only these acting API key UUIDs.'),
  isAutomated: z.boolean().optional().describe('True for automated only, false for human only.'),
  performedByMcp: z.boolean().optional().describe('True for MCP events only.'),
  performedByPrometheus: z.boolean().optional().describe('True for Agentic Assist events only.'),
  createdAtAfter: z.string().optional().describe('ISO 8601 earliest event time (inclusive).'),
  createdAtBefore: z.string().optional().describe('ISO 8601 latest event time (inclusive).'),
  includeTotal: z.boolean().optional().describe('Also return totalCount (slow on large orgs).'),
  airgapCookieIds: z.array(z.string()).optional().describe('Only these cookie UUIDs.'),
  airgapDataFlowIds: z.array(z.string()).optional().describe('Only these data flow UUIDs.'),
  airgapBundleIds: z.array(z.string()).optional().describe('Only these bundle UUIDs.'),
  dataSiloIds: z.array(z.string()).optional().describe('Only these data silo UUIDs.'),
  vendorIds: z.array(z.string()).optional().describe('Only these vendor UUIDs.'),
  privacyCenterIds: z.array(z.string()).optional().describe('Only these privacy center UUIDs.'),
  apiKeyIds: z.array(z.string()).optional().describe('Only these API key UUIDs.'),
  customFunctionIds: z.array(z.string()).optional().describe('Only these custom function UUIDs.'),
  maestroRuleIds: z.array(z.string()).optional().describe('Only these maestro rule UUIDs.'),
  assessmentFormIds: z.array(z.string()).optional().describe('Only these assessment form UUIDs.'),
});

export type ListAuditEventsInput = z.infer<typeof ListAuditEventsSchema>;

export function createListAuditEventsTool(
  deps: AuditEventsToolDeps,
  options?: AuditEventsToolOptions,
) {
  const productScope = options?.productScope;
  return defineTool({
    name: 'admin_list_audit_events',
    description:
      'List audit trail events grouped by transaction. ' +
      `Warning: ${UNTRUSTED_AUDIT_DATA_WARNING} ` +
      'Defaults to last 30 days without a resource/date filter.' +
      (productScope
        ? ` This server only returns ${productScope} audit events; the product argument cannot widen the scope.`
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
    zodSchema: ListAuditEventsSchema,
    handler: async ({
      limit,
      cursor,
      product,
      eventTypes,
      actorUserIds,
      actorApiKeyIds,
      isAutomated,
      performedByMcp,
      performedByPrometheus,
      createdAtAfter,
      createdAtBefore,
      includeTotal,
      airgapCookieIds,
      airgapDataFlowIds,
      airgapBundleIds,
      dataSiloIds,
      vendorIds,
      privacyCenterIds,
      apiKeyIds,
      customFunctionIds,
      maestroRuleIds,
      assessmentFormIds,
    }) => {
      if (productScope && product !== undefined && product !== productScope) {
        throw new Error(
          `This server only returns ${productScope} audit events` +
            (product === 'all'
              ? ' across every product'
              : `; product ${product} is not available here`) +
            '. Use the Admin server to query other products.',
        );
      }
      const effectiveProduct = productScope ?? product;
      const resourceFilter: Record<string, string[] | undefined> = {
        airgapCookieIds,
        airgapDataFlowIds,
        airgapBundleIds,
        dataSiloIds,
        vendorIds,
        privacyCenterIds,
        apiKeyIds,
        customFunctionIds,
        maestroRuleIds,
        assessmentFormIds,
      };
      const hasResourceFilter = Object.values(resourceFilter).some(
        (ids) => ids !== undefined && ids.length > 0,
      );
      const effectiveCreatedAtAfter =
        createdAtAfter ?? (hasResourceFilter ? undefined : defaultAuditWindowStart(new Date()));
      const filterBy: Record<string, unknown> = {
        ...(effectiveProduct && effectiveProduct !== 'all'
          ? { productScopes: [effectiveProduct] }
          : {}),
        ...(eventTypes?.length ? { codes: eventTypes } : {}),
        ...(actorUserIds?.length ? { actorUserIds } : {}),
        ...(actorApiKeyIds?.length ? { actorApiKeyIds } : {}),
        ...(typeof isAutomated === 'boolean' ? { isAutomated } : {}),
        ...(typeof performedByMcp === 'boolean' ? { performedByMcp } : {}),
        ...(typeof performedByPrometheus === 'boolean' ? { performedByPrometheus } : {}),
        ...(effectiveCreatedAtAfter ? { createdAtAfter: effectiveCreatedAtAfter } : {}),
        ...(createdAtBefore ? { createdAtBefore } : {}),
        ...(airgapCookieIds?.length ? { airgapCookieIds } : {}),
        ...(airgapDataFlowIds?.length ? { airgapDataFlowIds } : {}),
        ...(airgapBundleIds?.length ? { airgapBundleIds } : {}),
        ...(dataSiloIds?.length ? { dataSiloIds } : {}),
        ...(vendorIds?.length ? { vendorIds } : {}),
        ...(privacyCenterIds?.length ? { privacyCenterIds } : {}),
        ...(apiKeyIds?.length ? { apiKeyIds } : {}),
        ...(customFunctionIds?.length ? { customFunctionIds } : {}),
        ...(maestroRuleIds?.length ? { maestroRuleIds } : {}),
        ...(assessmentFormIds?.length ? { assessmentFormIds } : {}),
      };
      const result = await deps.listAuditEvents({
        first: limit ?? 25,
        after: cursor,
        filterBy,
        includeTotal: includeTotal ?? false,
      });
      const { transactions, truncatedResponse } = groupAuditEvents(result.nodes);
      return {
        untrustedDataWarning: UNTRUSTED_AUDIT_DATA_WARNING,
        transactions,
        pageInfo: {
          // A truncated page dropped transactions past the byte budget. The
          // backend cursor points past them, so following it would skip them.
          endCursor: truncatedResponse ? null : (result.pageInfo.endCursor ?? null),
          hasNextPage: result.pageInfo.hasNextPage,
        },
        truncatedResponse,
        ...(truncatedResponse
          ? {
              pageRetryHint:
                'Lower limit and retry this page from the same cursor to fetch the omitted transactions.',
            }
          : {}),
        dashboardUrl: buildAuditTrailDashboardUrl({
          dashboardUrl: deps.dashboardUrl,
          product: effectiveProduct,
          filterBy,
        }),
        ...(result.totalCount !== undefined ? { totalCount: result.totalCount } : {}),
      };
    },
  });
}
