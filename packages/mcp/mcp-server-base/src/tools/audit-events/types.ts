import type { AuditTrailProductScopeId } from '@transcend-io/privacy-types';

/** Raw audit event row returned by the auditEvents GraphQL query. */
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

/** Arguments for the shared audit events lister. */
export interface ListAuditEventsArgs {
  /** Page size; executors cap it at 100 */
  first?: number;
  /** Continuation cursor from the previous page */
  after?: string;
  /** Sparse audit event filters; omitted/undefined becomes `{}` on the wire */
  filterBy?: Record<string, unknown>;
  /** Select `totalCount` too. Counting is slow on large organizations. */
  includeTotal?: boolean;
}

/** Result of the shared audit events lister. */
export interface ListAuditEventsResult {
  /** Raw audit event rows for this page */
  nodes: AuditEventNode[];
  /** Backend pagination info for this page */
  pageInfo: {
    /** Cursor for the next page, when the backend returned one */
    endCursor?: string | null;
    /** Whether another page exists */
    hasNextPage: boolean;
    /** Whether a previous page exists */
    hasPreviousPage?: boolean;
    /** Cursor for the first row on this page */
    startCursor?: string | null;
  };
  /** Total matching transactions' events, only when `includeTotal` was set */
  totalCount?: number;
}

/** Dependencies the audit events tool factories run against. */
export interface AuditEventsToolDeps {
  /** List raw audit events through the auditEvents GraphQL query */
  listAuditEvents: (args: ListAuditEventsArgs) => Promise<ListAuditEventsResult>;
  /** Admin-dashboard base URL used to build deep links */
  dashboardUrl: string;
}

/** Per-server options for the audit events tool factories. */
export interface AuditEventsToolOptions {
  /**
   * Hard product ceiling for this server: both audit tools only ever query
   * this product. A caller-supplied `product` that differs (including
   * `all`) is rejected, so a narrow domain server cannot widen into
   * org-wide audit reads. Omit on servers that span every product by
   * design (Admin, Config).
   */
  productScope?: AuditTrailProductScopeId;
}
