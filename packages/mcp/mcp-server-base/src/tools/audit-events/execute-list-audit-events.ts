import type { TranscendGraphQLBase } from '../../clients/graphql/base.js';
import type { AuditEventNode, ListAuditEventsArgs, ListAuditEventsResult } from './types.js';

/** Raw audit event row from the wire, before nulls become `undefined`. */
interface RawAuditEventNode {
  id: string;
  createdAt: string;
  code: string;
  beforeState?: string | null;
  afterState?: string | null;
  additionalContext?: string | null;
  transactionUuid: string;
  performedByMcp?: boolean | null;
  performedByPrometheus?: boolean | null;
  actorUserId?: string | null;
  actorApiKeyId?: string | null;
  actorUser?: { id: string; name: string; email: string } | null;
  dataSiloId?: string | null;
  airgapCookieId?: string | null;
  airgapDataFlowId?: string | null;
  airgapBundleId?: string | null;
  vendorId?: string | null;
  privacyCenterId?: string | null;
  apiKeyId?: string | null;
  customFunctionId?: string | null;
  maestroRuleId?: string | null;
  assessmentFormId?: string | null;
}

interface RawAuditEventsResponse {
  auditEvents: {
    nodes: RawAuditEventNode[];
    totalCount?: number;
    pageInfo: {
      endCursor?: string | null;
      hasNextPage: boolean;
      hasPreviousPage?: boolean;
      startCursor?: string | null;
    };
  };
}

const ListAuditEventsDocument = /* GraphQL */ `
  query AdminListAuditEvents($first: Int, $after: String, $filterBy: AuditEventFiltersInput) {
    auditEvents(first: $first, after: $after, filterBy: $filterBy) {
      nodes {
        id
        createdAt
        code
        beforeState
        afterState
        additionalContext
        transactionUuid
        performedByMcp
        performedByPrometheus
        actorUserId
        actorApiKeyId
        actorUser {
          id
          name
          email
        }
        dataSiloId
        airgapCookieId
        airgapDataFlowId
        airgapBundleId
        vendorId
        privacyCenterId
        apiKeyId
        customFunctionId
        maestroRuleId
        assessmentFormId
      }
      pageInfo {
        endCursor
        hasNextPage
        hasPreviousPage
        startCursor
      }
    }
  }
`;

const ListAuditEventsWithTotalDocument = /* GraphQL */ `
  query AdminListAuditEventsWithTotal(
    $first: Int
    $after: String
    $filterBy: AuditEventFiltersInput
  ) {
    auditEvents(first: $first, after: $after, filterBy: $filterBy) {
      nodes {
        id
        createdAt
        code
        beforeState
        afterState
        additionalContext
        transactionUuid
        performedByMcp
        performedByPrometheus
        actorUserId
        actorApiKeyId
        actorUser {
          id
          name
          email
        }
        dataSiloId
        airgapCookieId
        airgapDataFlowId
        airgapBundleId
        vendorId
        privacyCenterId
        apiKeyId
        customFunctionId
        maestroRuleId
        assessmentFormId
      }
      totalCount
      pageInfo {
        endCursor
        hasNextPage
        hasPreviousPage
        startCursor
      }
    }
  }
`;

function mapRawAuditEventNode(node: RawAuditEventNode): AuditEventNode {
  return {
    id: node.id,
    createdAt: node.createdAt,
    code: node.code,
    beforeState: node.beforeState ?? undefined,
    afterState: node.afterState ?? undefined,
    additionalContext: node.additionalContext ?? undefined,
    transactionUuid: node.transactionUuid,
    performedByMcp: node.performedByMcp ?? undefined,
    performedByPrometheus: node.performedByPrometheus ?? undefined,
    actorUserId: node.actorUserId ?? undefined,
    actorApiKeyId: node.actorApiKeyId ?? undefined,
    actorUser: node.actorUser ?? undefined,
    dataSiloId: node.dataSiloId ?? undefined,
    airgapCookieId: node.airgapCookieId ?? undefined,
    airgapDataFlowId: node.airgapDataFlowId ?? undefined,
    airgapBundleId: node.airgapBundleId ?? undefined,
    vendorId: node.vendorId ?? undefined,
    privacyCenterId: node.privacyCenterId ?? undefined,
    apiKeyId: node.apiKeyId ?? undefined,
    customFunctionId: node.customFunctionId ?? undefined,
    maestroRuleId: node.maestroRuleId ?? undefined,
    assessmentFormId: node.assessmentFormId ?? undefined,
  };
}

/**
 * Bind the shared audit events lister to a GraphQL client. Servers whose
 * package has no generated auditEvents types use this executor; it sends the
 * same two documents the Admin server uses (with and without `totalCount`).
 */
export function createListAuditEventsExecutor(
  graphql: TranscendGraphQLBase,
): (args: ListAuditEventsArgs) => Promise<ListAuditEventsResult> {
  return async (args: ListAuditEventsArgs) => {
    const variables = {
      first: Math.min(args.first ?? 50, 100),
      after: args.after ?? null,
      filterBy: args.filterBy ?? {},
    };
    if (args.includeTotal) {
      const data = await graphql.makeRequest<RawAuditEventsResponse>(
        ListAuditEventsWithTotalDocument,
        variables,
      );
      return {
        nodes: data.auditEvents.nodes.map(mapRawAuditEventNode),
        pageInfo: {
          endCursor: data.auditEvents.pageInfo.endCursor ?? undefined,
          hasNextPage: data.auditEvents.pageInfo.hasNextPage,
          hasPreviousPage: data.auditEvents.pageInfo.hasPreviousPage,
          startCursor: data.auditEvents.pageInfo.startCursor ?? undefined,
        },
        totalCount: data.auditEvents.totalCount,
      };
    }
    const data = await graphql.makeRequest<RawAuditEventsResponse>(
      ListAuditEventsDocument,
      variables,
    );
    return {
      nodes: data.auditEvents.nodes.map(mapRawAuditEventNode),
      pageInfo: {
        endCursor: data.auditEvents.pageInfo.endCursor ?? undefined,
        hasNextPage: data.auditEvents.pageInfo.hasNextPage,
        hasPreviousPage: data.auditEvents.pageInfo.hasPreviousPage,
        startCursor: data.auditEvents.pageInfo.startCursor ?? undefined,
      },
    };
  };
}
