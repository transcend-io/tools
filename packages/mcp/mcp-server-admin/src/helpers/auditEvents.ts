import type { AuditEventNode } from '../graphql.js';

/** Per-value character cap for diff values in list mode. */
export const LIST_PER_VALUE_CAP_CHARS = 500;

/** Per-value character cap for diff values in single-transaction mode. */
export const GET_PER_VALUE_CAP_CHARS = 5000;

/** Maximum serialized characters for a whole audit response. */
export const MAX_AUDIT_RESPONSE_CHARS = 100_000;

/** Days in the default lookback window when no resource or date filter is set. */
export const DEFAULT_AUDIT_WINDOW_DAYS = 30;

/** Hyphenated audit trail product scope IDs, as used in the dashboard URL. */
export const AUDIT_TRAIL_PRODUCT_IDS = [
  'data-inventory',
  'consent',
  'preferences',
  'dsr-workflows',
  'privacy-center',
  'assessments',
  'sombra',
  'developer-tools',
  'administration',
] as const;

export type AuditTrailProductId = (typeof AUDIT_TRAIL_PRODUCT_IDS)[number];

/**
 * GraphQL `AuditTrailProductScopeId` members from the committed
 * `schema.graphql` snapshot. Defined locally rather than imported from
 * `__generated__` because live staging does not expose the enum yet and
 * the schema-drift check regenerates types from the live schema; the
 * generated import would break that typecheck until the backend filters
 * land. Switch to the generated type once staging carries the enum.
 */
export type AuditTrailProductScopeId =
  | 'DATA_INVENTORY'
  | 'CONSENT'
  | 'PREFERENCES'
  | 'DSR_WORKFLOWS'
  | 'PRIVACY_CENTER'
  | 'ASSESSMENTS'
  | 'SOMBRA'
  | 'DEVELOPER_TOOLS'
  | 'ADMINISTRATION';

/**
 * GraphQL enum members for each product scope ID. GraphQL names cannot
 * contain hyphens, so the schema-graphql snapshot uses screaming-snake
 * members that the backend maps back to the hyphenated scope IDs.
 */
export const PRODUCT_SCOPE_GRAPHQL_VALUES: Record<AuditTrailProductId, AuditTrailProductScopeId> = {
  'data-inventory': 'DATA_INVENTORY',
  consent: 'CONSENT',
  preferences: 'PREFERENCES',
  'dsr-workflows': 'DSR_WORKFLOWS',
  'privacy-center': 'PRIVACY_CENTER',
  assessments: 'ASSESSMENTS',
  sombra: 'SOMBRA',
  'developer-tools': 'DEVELOPER_TOOLS',
  administration: 'ADMINISTRATION',
};

/** One changed top-level field between before and after state. */
export interface AuditEventChange {
  /** Top-level state field that changed */
  field: string;
  /** Value before the change; objects are stringified, primitives stay as-is */
  before: unknown;
  /** Value after the change; objects are stringified, primitives stay as-is */
  after: unknown;
  /** Whether either value was truncated to the per-value cap */
  truncated: boolean;
}

/** Resource ID fields carried on a shaped audit event, only when present. */
export interface AuditEventResourceIds {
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

/** Shaped audit event for list mode. */
export interface ShapedAuditEvent extends AuditEventResourceIds {
  /** Audit event code, for example `DATA_SILO` */
  code: string;
  /** Changed fields between before and after state */
  changes: AuditEventChange[];
  /** Parsed extra event context, with sensitive fields stripped */
  additionalContext: unknown;
}

/** Shaped audit event for single-transaction mode, with full before and after. */
export interface ShapedAuditTransactionEvent extends AuditEventResourceIds {
  /** Audit event code, for example `DATA_SILO` */
  code: string;
  /** Parsed state before the change */
  before: unknown;
  /** Parsed state after the change */
  after: unknown;
  /** Parsed extra event context, with sensitive fields stripped */
  additionalContext: unknown;
  /** Changed fields between before and after state */
  changes: AuditEventChange[];
}

/** Who performed a transaction. */
export interface AuditTransactionActor {
  /** Actor kind */
  type: 'user' | 'apiKey' | 'automation';
  /** Acting user or API key UUID, null for automation */
  id: string | null;
  /** Display label for the actor, null when unknown */
  label: string | null;
}

/** Events from one transaction, grouped in first-seen order. */
export interface AuditTransaction {
  /** Transaction UUID */
  transactionUuid: string;
  /** ISO timestamp of the first event in the transaction */
  createdAt: string;
  /** Who performed the transaction */
  actor: AuditTransactionActor;
  /** Channel that performed the transaction */
  channel: 'mcp' | 'prometheus' | 'ui';
  /** Events in the transaction, in first-seen order */
  events: ShapedAuditEvent[];
}

/**
 * Parse a beforeState, afterState, or additionalContext value. Valid JSON
 * becomes the parsed value. Anything else stays the raw string. A missing
 * value becomes null.
 */
export function parseAuditState(value: string | undefined | null): unknown {
  if (value === undefined || value === null) {
    return null;
  }
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

/**
 * Remove every `saaSContext` key from a parsed value, recursively. The
 * backend resolver already strips it; this is defense in depth so the MCP
 * surface never emits it.
 */
export function stripSaaSContext(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripSaaSContext(item));
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (key === 'saaSContext') {
        continue;
      }
      result[key] = stripSaaSContext(entry);
    }
    return result;
  }
  return value;
}

/** Whether a string looks like a JWT (three base64url segments). */
function looksLikeJwt(value: string): boolean {
  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value);
}

/** Drop string values that look like JWTs, recursively. */
function stripJwtLikeValues(value: unknown): unknown {
  if (typeof value === 'string') {
    return looksLikeJwt(value) ? undefined : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripJwtLikeValues(item));
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      const cleaned = stripJwtLikeValues(entry);
      if (cleaned !== undefined) {
        result[key] = cleaned;
      }
    }
    return result;
  }
  return value;
}

/** Read a top-level string field from a parsed state value, if present. */
function readStringField(value: unknown, field: string): string | undefined {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const entry = (value as Record<string, unknown>)[field];
    return typeof entry === 'string' ? entry : undefined;
  }
  return undefined;
}

/** Whether an event code is a custom function code change. */
function isCustomFunctionCodeEvent(code: string): boolean {
  return code === 'CUSTOM_FUNCTION_CODE' || code === 'CustomFunctionCode';
}

/** Prepare parsed before and after values for one event. */
function prepareEventStates(node: AuditEventNode): {
  before: unknown;
  after: unknown;
  additionalContext: unknown;
  isCustomFunctionCode: boolean;
} {
  const parsedBefore = stripSaaSContext(parseAuditState(node.beforeState));
  const parsedAfter = stripSaaSContext(parseAuditState(node.afterState));
  const parsedContext = stripSaaSContext(parseAuditState(node.additionalContext));
  if (!isCustomFunctionCodeEvent(node.code)) {
    return {
      before: parsedBefore,
      after: parsedAfter,
      additionalContext: parsedContext,
      isCustomFunctionCode: false,
    };
  }
  const sombraId =
    readStringField(parsedContext, 'sombraId') ??
    readStringField(parsedBefore, 'sombraId') ??
    readStringField(parsedAfter, 'sombraId') ??
    null;
  const replacement = { codeChanged: true, sombraId };
  return {
    before: replacement,
    after: replacement,
    additionalContext: stripJwtLikeValues(parsedContext),
    isCustomFunctionCode: true,
  };
}

/** Stringify or pass through one diff value, applying the per-value cap. */
function prepareDiffValue(
  value: unknown,
  capChars: number,
): { value: unknown; truncated: boolean } {
  if (value === null || value === undefined) {
    return { value: value ?? null, truncated: false };
  }
  if (typeof value === 'string') {
    if (value.length > capChars) {
      return { value: value.slice(0, capChars), truncated: true };
    }
    return { value, truncated: false };
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return { value, truncated: false };
  }
  const stringified = JSON.stringify(value);
  if (stringified.length > capChars) {
    return { value: stringified.slice(0, capChars), truncated: true };
  }
  return { value: stringified, truncated: false };
}

/** Whether two values differ, comparing by JSON text. */
function valuesDiffer(before: unknown, after: unknown): boolean {
  return JSON.stringify(before ?? null) !== JSON.stringify(after ?? null);
}

/** Diff parsed before and after top-level keys into change entries. */
export function diffAuditStates(
  before: unknown,
  after: unknown,
  capChars: number,
): AuditEventChange[] {
  const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);
  if (!isPlainObject(before) || !isPlainObject(after)) {
    if (!valuesDiffer(before, after)) {
      return [];
    }
    const preparedBefore = prepareDiffValue(before, capChars);
    const preparedAfter = prepareDiffValue(after, capChars);
    return [
      {
        field: 'value',
        before: preparedBefore.value,
        after: preparedAfter.value,
        truncated: preparedBefore.truncated || preparedAfter.truncated,
      },
    ];
  }
  const fields = [...Object.keys(before)];
  for (const field of Object.keys(after)) {
    if (!fields.includes(field)) {
      fields.push(field);
    }
  }
  const changes: AuditEventChange[] = [];
  for (const field of fields) {
    if (!valuesDiffer(before[field], after[field])) {
      continue;
    }
    const preparedBefore = prepareDiffValue(before[field], capChars);
    const preparedAfter = prepareDiffValue(after[field], capChars);
    changes.push({
      field,
      before: preparedBefore.value,
      after: preparedAfter.value,
      truncated: preparedBefore.truncated || preparedAfter.truncated,
    });
  }
  return changes;
}

/** Collect the resource ID fields present on one event. */
function resourceIdsFor(node: AuditEventNode): AuditEventResourceIds {
  const ids: AuditEventResourceIds = {};
  if (node.dataSiloId) ids.dataSiloId = node.dataSiloId;
  if (node.airgapCookieId) ids.airgapCookieId = node.airgapCookieId;
  if (node.airgapDataFlowId) ids.airgapDataFlowId = node.airgapDataFlowId;
  if (node.airgapBundleId) ids.airgapBundleId = node.airgapBundleId;
  if (node.vendorId) ids.vendorId = node.vendorId;
  if (node.privacyCenterId) ids.privacyCenterId = node.privacyCenterId;
  if (node.apiKeyId) ids.apiKeyId = node.apiKeyId;
  if (node.customFunctionId) ids.customFunctionId = node.customFunctionId;
  if (node.maestroRuleId) ids.maestroRuleId = node.maestroRuleId;
  if (node.assessmentFormId) ids.assessmentFormId = node.assessmentFormId;
  return ids;
}

/** Shape one event for list mode: code, resource IDs, changes, and context. */
export function shapeAuditEvent(node: AuditEventNode, capChars: number): ShapedAuditEvent {
  const prepared = prepareEventStates(node);
  const changes = prepared.isCustomFunctionCode
    ? [
        {
          field: 'code',
          before: prepared.before,
          after: prepared.after,
          truncated: false,
        },
      ]
    : diffAuditStates(prepared.before, prepared.after, capChars);
  return {
    code: node.code,
    ...resourceIdsFor(node),
    changes,
    additionalContext: prepared.additionalContext,
  };
}

/** Shape one event for single-transaction mode, keeping full before and after. */
export function shapeAuditTransactionEvent(
  node: AuditEventNode,
  capChars: number,
): ShapedAuditTransactionEvent {
  const prepared = prepareEventStates(node);
  return {
    code: node.code,
    ...resourceIdsFor(node),
    before: prepared.before,
    after: prepared.after,
    additionalContext: prepared.additionalContext,
    changes: prepared.isCustomFunctionCode
      ? [
          {
            field: 'code',
            before: prepared.before,
            after: prepared.after,
            truncated: false,
          },
        ]
      : diffAuditStates(prepared.before, prepared.after, capChars),
  };
}

/** Resolve the actor for one event. */
function actorFor(node: AuditEventNode): AuditTransactionActor {
  if (node.actorUserId || node.actorUser) {
    return {
      type: 'user',
      id: node.actorUserId ?? node.actorUser?.id ?? null,
      label: node.actorUser?.name ?? node.actorUser?.email ?? node.actorUserId ?? null,
    };
  }
  if (node.actorApiKeyId) {
    return { type: 'apiKey', id: node.actorApiKeyId, label: node.actorApiKeyId };
  }
  return { type: 'automation', id: null, label: null };
}

/** Resolve the channel for one event. */
function channelFor(node: AuditEventNode): AuditTransaction['channel'] {
  if (node.performedByMcp) {
    return 'mcp';
  }
  if (node.performedByPrometheus) {
    return 'prometheus';
  }
  return 'ui';
}

/**
 * Group events by transaction UUID in first-seen order. Stops adding
 * transactions once the serialized response would pass the character
 * budget, and reports that with `truncatedResponse`.
 */
export function groupAuditEvents(
  nodes: AuditEventNode[],
  options?: {
    /** Per-value diff cap in characters */
    perValueCapChars?: number;
    /** Whole-response serialized character budget */
    maxSerializedChars?: number;
  },
): { transactions: AuditTransaction[]; truncatedResponse: boolean } {
  const perValueCapChars = options?.perValueCapChars ?? LIST_PER_VALUE_CAP_CHARS;
  const maxSerializedChars = options?.maxSerializedChars ?? MAX_AUDIT_RESPONSE_CHARS;
  const byTransaction = new Map<string, AuditTransaction>();
  for (const node of nodes) {
    let transaction = byTransaction.get(node.transactionUuid);
    if (!transaction) {
      transaction = {
        transactionUuid: node.transactionUuid,
        createdAt: node.createdAt,
        actor: actorFor(node),
        channel: channelFor(node),
        events: [],
      };
      byTransaction.set(node.transactionUuid, transaction);
    }
    transaction.events.push(shapeAuditEvent(node, perValueCapChars));
  }
  const transactions: AuditTransaction[] = [];
  let truncatedResponse = false;
  let serializedChars = 2;
  for (const transaction of byTransaction.values()) {
    const serialized = JSON.stringify(transaction).length;
    if (transactions.length > 0 && serializedChars + serialized > maxSerializedChars) {
      truncatedResponse = true;
      break;
    }
    transactions.push(transaction);
    serializedChars += serialized + 1;
  }
  if (serializedChars > maxSerializedChars) {
    truncatedResponse = true;
  }
  return { transactions, truncatedResponse };
}

/**
 * Build the dashboard audit trail URL for the same filters sent to GraphQL.
 * The product parameter is omitted when the product is `all` or absent.
 */
export function buildAuditTrailDashboardUrl(options: {
  /** Dashboard base URL, for example `https://app.transcend.io` */
  dashboardUrl: string;
  /** Hyphenated product scope ID, or `all` */
  product?: string;
  /** The same filters object sent to GraphQL */
  filterBy: Record<string, unknown>;
}): string {
  const base = options.dashboardUrl.replace(/\/+$/, '');
  const params = new URLSearchParams();
  if (options.product && options.product !== 'all') {
    params.set('product', options.product);
  }
  params.set('filters', JSON.stringify(options.filterBy));
  return `${base}/admin/audit-trail?${params.toString()}`;
}

/** ISO timestamp for the start of the default lookback window, from `now`. */
export function defaultAuditWindowStart(now: Date): string {
  const start = new Date(now.getTime() - DEFAULT_AUDIT_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  return start.toISOString();
}
