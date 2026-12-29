import {
  derivePageInfo,
  TranscendGraphQLBase,
  type ApiKey,
  type ListOptions,
  type Organization,
  type PaginatedResponse,
  type Team,
  type User,
} from '@transcend-io/mcp-server-base';

import { graphql } from './__generated__/gql.js';
import type {
  AdminListAuditEventsQuery,
  AuditEventFiltersInput,
  UserFiltersInput,
  UserOrder,
} from './__generated__/graphql.js';

type RawAuditEventNode = AdminListAuditEventsQuery['auditEvents']['nodes'][number];

/**
 * User row returned by {@link AdminMixin.listUsers}, matching Admin Users fields.
 */
export interface ListedUser {
  /** User UUID */
  id: string;
  /** Email address */
  email: string;
  /** Display name */
  name: string;
  /** Whether the user is an organization administrator */
  isAdmin: boolean;
  /** Whether the user has been invited but not onboarded */
  isInvited: boolean;
  /** Whether the account is locked */
  isLocked: boolean;
  /** ISO timestamp of last login, if any */
  lastLoggedIn?: string;
  /** Teams the user belongs to */
  teams: {
    /** Team UUID */
    id: string;
    /** Team display name */
    name: string;
  }[];
  /** Directly assigned scopes */
  scopes: {
    /** ScopeName enum value */
    name: string;
  }[];
}

const GetOrganizationDoc = graphql(/* GraphQL */ `
  query AdminGetOrganization {
    organization {
      id
      name
      uri
      createdAt
    }
  }
`);

const GetCurrentUserDoc = graphql(/* GraphQL */ `
  query AdminGetCurrentUser {
    user {
      id
      email
      name
      createdAt
    }
  }
`);

const ListUsersDoc = graphql(/* GraphQL */ `
  query AdminListUsers(
    $first: Int
    $offset: Int
    $filterBy: UserFiltersInput
    $orderBy: [UserOrder!]
  ) {
    users(first: $first, offset: $offset, filterBy: $filterBy, orderBy: $orderBy) {
      nodes {
        id
        email
        name
        isAdmin
        isInvited
        isLocked
        lastLoggedIn
        teams {
          id
          name
        }
        scopes {
          name
        }
      }
      totalCount
    }
  }
`);

/** Raw audit event row returned by {@link AdminMixin.listAuditEvents}. */
export interface AuditEventNode {
  /** Audit event UUID */
  id: string;
  /** ISO timestamp of the event */
  createdAt: string;
  /** Audit event code, for example `DATA_SILO` */
  code: string;
  /** JSON string (or raw string) holding the state before the change */
  beforeState?: string;
  /** JSON string (or raw string) holding the state after the change */
  afterState?: string;
  /** JSON string (or raw string) holding extra event context */
  additionalContext?: string;
  /** Transaction UUID grouping events from one action */
  transactionUuid: string;
  /** Whether an MCP client performed the action */
  performedByMcp?: boolean;
  /** Whether Agentic Assist performed the action */
  performedByPrometheus?: boolean;
  /** Acting user UUID, when a user acted */
  actorUserId?: string;
  /** Acting API key UUID, when an API key acted */
  actorApiKeyId?: string;
  /** Acting user preview, when a user acted */
  actorUser?: { id: string; name: string; email: string };
  /** Affected data silo UUID */
  dataSiloId?: string;
  /** Affected airgap cookie UUID */
  airgapCookieId?: string;
  /** Affected airgap data flow UUID */
  airgapDataFlowId?: string;
  /** Affected airgap bundle UUID */
  airgapBundleId?: string;
  /** Affected vendor UUID */
  vendorId?: string;
  /** Affected privacy center UUID */
  privacyCenterId?: string;
  /** Affected API key UUID */
  apiKeyId?: string;
  /** Affected custom function UUID */
  customFunctionId?: string;
  /** Affected maestro rule UUID */
  maestroRuleId?: string;
  /** Affected assessment form UUID */
  assessmentFormId?: string;
}

const ListAuditEventsDoc = graphql(/* GraphQL */ `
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
`);

const ListAuditEventsWithTotalDoc = graphql(/* GraphQL */ `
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
`);

const ListTeamsDoc = graphql(/* GraphQL */ `
  query AdminListTeams($first: Int, $offset: Int) {
    teams(first: $first, offset: $offset) {
      nodes {
        id
        name
      }
      totalCount
    }
  }
`);

const ListApiKeysDoc = graphql(/* GraphQL */ `
  query AdminListApiKeys($first: Int, $offset: Int) {
    apiKeys(first: $first, offset: $offset) {
      nodes {
        id
        title
        scopes {
          id
          name
        }
        lastUsedAt
        createdAt
      }
      totalCount
    }
  }
`);

export class AdminMixin extends TranscendGraphQLBase {
  async getOrganization(): Promise<Organization> {
    const data = await this.makeRequest(GetOrganizationDoc);
    return {
      id: data.organization.id,
      name: data.organization.name,
      uri: data.organization.uri,
      createdAt: data.organization.createdAt,
    };
  }

  async getCurrentUser(): Promise<User> {
    const data = await this.makeRequest(GetCurrentUserDoc);
    if (!data.user) {
      throw new Error('No user is currently authenticated for this API key.');
    }
    return {
      id: data.user.id,
      email: data.user.email,
      name: data.user.name,
      isActive: true,
      createdAt: new Date(0).toISOString(),
    };
  }

  async listUsers(
    options?: Omit<ListOptions, 'filterBy' | 'orderBy'> & {
      /** Sparse UserFiltersInput; omitted/undefined becomes `{}` on the wire */
      filterBy?: UserFiltersInput;
      /** Sort clauses; defaults to null (server default) when omitted */
      orderBy?: UserOrder[];
    },
  ): Promise<PaginatedResponse<ListedUser>> {
    // Always send an object. Omitting `$filterBy` still resolves to null on the
    // wire (query still has `filterBy: $filterBy`), and `null` crashes the
    // users resolver (`Cannot read properties of null (reading 'ids')`).
    const first = Math.min(options?.first ?? 50, 100);
    const offset = options?.offset ?? 0;
    const data = await this.makeRequest(ListUsersDoc, {
      first,
      offset,
      filterBy: options?.filterBy ?? {},
      orderBy: options?.orderBy ?? null,
    });
    return {
      nodes: data.users.nodes.map((node) => ({
        id: node.id,
        email: node.email,
        name: node.name,
        isAdmin: node.isAdmin,
        isInvited: node.isInvited,
        isLocked: node.isLocked,
        lastLoggedIn: node.lastLoggedIn ?? undefined,
        teams: node.teams.map((team) => ({
          id: team.id,
          name: team.name,
        })),
        scopes: node.scopes.map((scope) => ({
          name: scope.name,
        })),
      })),
      pageInfo: derivePageInfo({
        offset,
        nodeCount: data.users.nodes.length,
        totalCount: data.users.totalCount,
      }),
      totalCount: data.users.totalCount,
    };
  }

  async listTeams(options?: ListOptions): Promise<PaginatedResponse<Team>> {
    const offset = options?.offset ?? 0;
    const data = await this.makeRequest(ListTeamsDoc, {
      first: Math.min(options?.first ?? 50, 100),
      offset,
    });
    return {
      nodes: data.teams.nodes.map((node) => ({
        id: node.id,
        name: node.name,
        createdAt: new Date(0).toISOString(),
      })),
      pageInfo: derivePageInfo({
        offset,
        nodeCount: data.teams.nodes.length,
        totalCount: data.teams.totalCount,
      }),
      totalCount: data.teams.totalCount,
    };
  }

  async listApiKeys(options?: ListOptions): Promise<PaginatedResponse<ApiKey>> {
    const offset = options?.offset ?? 0;
    const data = await this.makeRequest(ListApiKeysDoc, {
      first: Math.min(options?.first ?? 50, 100),
      offset,
    });
    return {
      nodes: data.apiKeys.nodes.map((node) => ({
        id: node.id,
        title: node.title,
        scopes: node.scopes.map((scope) => ({
          id: scope.id,
          name: scope.name,
        })),
        lastUsedAt: node.lastUsedAt ?? undefined,
        createdAt: node.createdAt,
      })),
      pageInfo: derivePageInfo({
        offset,
        nodeCount: data.apiKeys.nodes.length,
        totalCount: data.apiKeys.totalCount,
      }),
      totalCount: data.apiKeys.totalCount,
    };
  }

  async listAuditEvents(options?: {
    /** Page size; capped at 100 */
    first?: number;
    /** Continuation cursor from the previous page */
    after?: string;
    /** Sparse AuditEventFiltersInput; omitted/undefined becomes `{}` on the wire */
    filterBy?: AuditEventFiltersInput;
    /** Select `totalCount` too. Counting is slow on large organizations. */
    includeTotal?: boolean;
  }): Promise<{
    nodes: AuditEventNode[];
    pageInfo: {
      endCursor?: string;
      hasNextPage: boolean;
      hasPreviousPage: boolean;
      startCursor?: string;
    };
    totalCount?: number;
  }> {
    const variables = {
      first: Math.min(options?.first ?? 50, 100),
      after: options?.after ?? null,
      filterBy: options?.filterBy ?? {},
    };
    const mapNode = (node: RawAuditEventNode): AuditEventNode => ({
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
    });
    if (options?.includeTotal) {
      const data = await this.makeRequest(ListAuditEventsWithTotalDoc, variables);
      return {
        nodes: data.auditEvents.nodes.map(mapNode),
        pageInfo: {
          endCursor: data.auditEvents.pageInfo.endCursor ?? undefined,
          hasNextPage: data.auditEvents.pageInfo.hasNextPage,
          hasPreviousPage: data.auditEvents.pageInfo.hasPreviousPage,
          startCursor: data.auditEvents.pageInfo.startCursor ?? undefined,
        },
        totalCount: data.auditEvents.totalCount,
      };
    }
    const data = await this.makeRequest(ListAuditEventsDoc, variables);
    return {
      nodes: data.auditEvents.nodes.map(mapNode),
      pageInfo: {
        endCursor: data.auditEvents.pageInfo.endCursor ?? undefined,
        hasNextPage: data.auditEvents.pageInfo.hasNextPage,
        hasPreviousPage: data.auditEvents.pageInfo.hasPreviousPage,
        startCursor: data.auditEvents.pageInfo.startCursor ?? undefined,
      },
    };
  }
}
