import {
  AuditEventCode,
  AuditTrailProductScopeId,
  auditTrailProductScopeIdToGraphQL,
} from '@transcend-io/privacy-types';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import type { AuditEventNode } from '../src/graphql.js';
import { getAdminTools } from '../src/tools.js';
import { ListAuditEventsSchema } from '../src/tools/admin_list_audit_events.js';

const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzb21icmFJZCI6InNvbWJyYS0xIn0.signaturepart';

function auditNode(overrides: Partial<AuditEventNode> = {}): AuditEventNode {
  return {
    id: 'event-1',
    createdAt: '2026-12-01T00:00:00.000Z',
    code: AuditEventCode.DataSilo,
    beforeState: JSON.stringify({ title: 'Before' }),
    afterState: JSON.stringify({ title: 'After' }),
    additionalContext: JSON.stringify({}),
    transactionUuid: 'tx-1',
    performedByMcp: false,
    performedByPrometheus: false,
    actorUserId: 'user-1',
    actorUser: { id: 'user-1', name: 'Alice Example', email: 'alice@example.com' },
    ...overrides,
  };
}

describe('admin_list_audit_events', () => {
  const mockGraphql = {
    listAuditEvents: vi.fn(),
  };

  const getTool = () => {
    const tools = getAdminTools({
      rest: {} as never,
      graphql: mockGraphql as never,
      dashboardUrl: 'https://app.transcend.io',
    });
    return tools.find((t) => t.name === 'admin_list_audit_events')!;
  };

  beforeEach(() => {
    mockGraphql.listAuditEvents.mockReset();
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [auditNode()],
      pageInfo: { endCursor: 'cursor-1', hasNextPage: true, hasPreviousPage: false },
    });
  });

  it('groups events by transaction in first-seen order with actor and channel', async () => {
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [
        auditNode({ id: 'e1', transactionUuid: 'tx-a', performedByMcp: true }),
        auditNode({
          id: 'e2',
          transactionUuid: 'tx-b',
          actorUserId: undefined,
          actorUser: undefined,
          actorApiKeyId: 'key-1',
        }),
        auditNode({
          id: 'e3',
          transactionUuid: 'tx-a',
          code: AuditEventCode.Vendor,
          vendorId: 'vendor-1',
        }),
      ],
      pageInfo: { endCursor: 'cursor-1', hasNextPage: true, hasPreviousPage: false },
    });

    const result = (await getTool().handler({})) as {
      transactions: Array<{
        transactionUuid: string;
        actor: { type: string; id: string | null; label: string | null };
        channel: string;
        events: Array<{
          code: string;
          vendorId?: string;
          changes: Array<{ field: string; before: unknown; after: unknown }>;
        }>;
      }>;
      pageInfo: { endCursor: string | null; hasNextPage: boolean };
      truncatedResponse: boolean;
    };

    expect(result.transactions.map((t) => t.transactionUuid)).toEqual(['tx-a', 'tx-b']);
    expect(result.transactions[0].events).toHaveLength(2);
    expect(result.transactions[0].actor).toEqual({
      type: 'user',
      id: 'user-1',
      label: 'Alice Example',
    });
    expect(result.transactions[0].channel).toBe('mcp');
    expect(result.transactions[1].actor.type).toBe('apiKey');
    expect(result.transactions[1].channel).toBe('ui');
    expect(result.transactions[0].events[1].vendorId).toBe('vendor-1');
    expect(result.transactions[0].events[0].changes).toEqual([
      { field: 'title', before: 'Before', after: 'After', truncated: false },
    ]);
    expect(result.pageInfo).toEqual({ endCursor: 'cursor-1', hasNextPage: true });
    expect(result.truncatedResponse).toBe(false);
    expect(result).not.toHaveProperty('pageRetryHint');
  });

  it('never emits a custom function code JWT and shows codeChanged with sombraId', async () => {
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [
        auditNode({
          code: AuditEventCode.CustomFunctionCode,
          customFunctionId: 'fn-1',
          beforeState: JSON.stringify({ code: JWT }),
          afterState: JSON.stringify({ code: JWT }),
          additionalContext: JSON.stringify({ sombraId: 'sombra-1' }),
        }),
      ],
      pageInfo: { endCursor: null, hasNextPage: false, hasPreviousPage: false },
    });

    const result = await getTool().handler({ customFunctionIds: ['fn-1'] });
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain(JWT);
    expect(serialized).toContain('"codeChanged":true');
    expect(serialized).toContain('"sombraId":"sombra-1"');
  });

  it('never emits saaSContext anywhere in the output', async () => {
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [
        auditNode({
          beforeState: JSON.stringify({ title: 'Before', saaSContext: { secret: 'x' } }),
          afterState: JSON.stringify({
            title: 'After',
            nested: { saaSContext: 'hidden' },
          }),
          additionalContext: JSON.stringify({ saaSContext: { token: 'hidden' }, keep: 1 }),
        }),
      ],
      pageInfo: { endCursor: null, hasNextPage: false, hasPreviousPage: false },
    });

    const result = await getTool().handler({});
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain('saaSContext');
    expect(serialized).not.toContain('hidden');
  });

  it('marks diff values over the per-value cap as truncated', async () => {
    const long = 'x'.repeat(600);
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [
        auditNode({
          beforeState: JSON.stringify({ title: 'short' }),
          afterState: JSON.stringify({ title: long }),
        }),
      ],
      pageInfo: { endCursor: null, hasNextPage: false, hasPreviousPage: false },
    });

    const result = (await getTool().handler({})) as {
      transactions: Array<{
        events: Array<{ changes: Array<{ truncated: boolean; after: string }> }>;
      }>;
    };

    const change = result.transactions[0].events[0].changes[0];
    expect(change.truncated).toBe(true);
    expect(change.after).toHaveLength(500);
  });

  it('sets truncatedResponse and stops adding transactions over the byte budget', async () => {
    const big = 'y'.repeat(600);
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: Array.from({ length: 300 }, (_, i) =>
        auditNode({
          id: `e${i}`,
          transactionUuid: `tx-${i}`,
          beforeState: JSON.stringify({ title: 'a' }),
          afterState: JSON.stringify({ title: big }),
        }),
      ),
      pageInfo: { endCursor: 'cursor-1', hasNextPage: true, hasPreviousPage: false },
    });

    const result = (await getTool().handler({})) as {
      transactions: unknown[];
      pageInfo: { endCursor: string | null; hasNextPage: boolean };
      truncatedResponse: boolean;
      pageRetryHint?: string;
    };

    expect(result.truncatedResponse).toBe(true);
    expect(result.transactions.length).toBeGreaterThan(0);
    expect(result.transactions.length).toBeLessThan(300);
    expect(result.pageInfo.endCursor).toBeNull();
    expect(result.pageInfo.hasNextPage).toBe(true);
    expect(result.pageRetryHint).toContain('Lower limit and retry this page');
  });

  it('defaults to a 30 day window when no resource filter is set', async () => {
    const before = Date.now();
    await getTool().handler({});
    const after = Date.now();

    const call = mockGraphql.listAuditEvents.mock.calls[0][0] as {
      first: number;
      filterBy: { createdAtAfter?: string };
    };
    expect(call.first).toBe(25);
    const windowStart = new Date(call.filterBy.createdAtAfter!).getTime();
    expect(windowStart).toBeLessThanOrEqual(before - 29 * 24 * 60 * 60 * 1000);
    expect(windowStart).toBeGreaterThanOrEqual(after - 31 * 24 * 60 * 60 * 1000);
  });

  it('skips the default window when a resource filter is set', async () => {
    await getTool().handler({ dataSiloIds: ['silo-1'] });

    const call = mockGraphql.listAuditEvents.mock.calls[0][0] as {
      filterBy: Record<string, unknown>;
    };
    expect(call.filterBy).toEqual({ dataSiloIds: ['silo-1'] });
  });

  it('maps product and eventTypes into filterBy and builds the dashboard URL', async () => {
    const result = (await getTool().handler({
      product: AuditTrailProductScopeId.DataInventory,
      eventTypes: [AuditEventCode.DataSilo],
      limit: 10,
      cursor: 'cursor-0',
    })) as { dashboardUrl: string };

    const call = mockGraphql.listAuditEvents.mock.calls[0][0] as {
      first: number;
      after?: string;
      filterBy: Record<string, unknown>;
    };
    expect(call.first).toBe(10);
    expect(call.after).toBe('cursor-0');
    expect(call.filterBy.productScopes).toEqual([
      auditTrailProductScopeIdToGraphQL(AuditTrailProductScopeId.DataInventory),
    ]);
    expect(call.filterBy.codes).toEqual([AuditEventCode.DataSilo]);

    const url = new URL(result.dashboardUrl);
    expect(`${url.origin}${url.pathname}`).toBe('https://app.transcend.io/admin/audit-trail');
    expect(url.searchParams.get('product')).toBe(AuditTrailProductScopeId.DataInventory);
    const filters = JSON.parse(url.searchParams.get('filters')!) as Record<string, unknown>;
    // `productScopes` stays out of the dashboard filters: the dashboard
    // scopes from `?product=` and spreads `filters` into GraphQL `filterBy`.
    expect(filters).not.toHaveProperty('productScopes');
    const { productScopes: _productScopes, ...expectedFilters } = call.filterBy;
    expect(filters).toEqual(expectedFilters);
  });

  it('omits the product param for all and only counts total when asked', async () => {
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [],
      pageInfo: { endCursor: null, hasNextPage: false, hasPreviousPage: false },
      totalCount: 42,
    });

    const result = (await getTool().handler({ product: 'all', includeTotal: true })) as {
      dashboardUrl: string;
      totalCount?: number;
    };

    const url = new URL(result.dashboardUrl);
    expect(url.searchParams.get('product')).toBeNull();
    expect(result.totalCount).toBe(42);
    expect(mockGraphql.listAuditEvents.mock.calls[0][0].includeTotal).toBe(true);
  });

  it('rejects an unknown audit event code', () => {
    expect(() =>
      ListAuditEventsSchema.parse({ eventTypes: ['NOT_AN_AUDIT_EVENT_CODE'] }),
    ).toThrow();
  });
});

describe('admin_get_audit_transaction', () => {
  const mockGraphql = {
    listAuditEvents: vi.fn(),
  };

  const getTool = () => {
    const tools = getAdminTools({
      rest: {} as never,
      graphql: mockGraphql as never,
      dashboardUrl: 'https://app.transcend.io',
    });
    return tools.find((t) => t.name === 'admin_get_audit_transaction')!;
  };

  beforeEach(() => {
    mockGraphql.listAuditEvents.mockReset();
  });

  it('returns full before and after for every event in the transaction', async () => {
    const transactionUuid = crypto.randomUUID();
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [
        auditNode({
          transactionUuid,
          beforeState: JSON.stringify({ title: 'Before', untouched: 1 }),
          afterState: JSON.stringify({ title: 'After', untouched: 1 }),
        }),
        auditNode({
          id: 'event-2',
          transactionUuid,
          code: AuditEventCode.Vendor,
          vendorId: 'vendor-1',
          beforeState: JSON.stringify({ title: 'Old vendor' }),
          afterState: JSON.stringify({ title: 'New vendor' }),
        }),
      ],
      pageInfo: { endCursor: null, hasNextPage: false, hasPreviousPage: false },
    });

    const result = (await getTool().handler({ transactionUuid })) as {
      transactionUuid: string;
      events: Array<{
        code: string;
        before: unknown;
        after: unknown;
        changes: Array<{ field: string; before: unknown; after: unknown }>;
      }>;
      dashboardUrl: string;
    };

    expect(mockGraphql.listAuditEvents).toHaveBeenCalledWith({
      first: 100,
      filterBy: { transactionUuids: [transactionUuid] },
    });
    expect(result.transactionUuid).toBe(transactionUuid);
    expect(result.events).toHaveLength(2);
    expect(result.events[0].before).toEqual({ title: 'Before', untouched: 1 });
    expect(result.events[0].after).toEqual({ title: 'After', untouched: 1 });
    expect(result.events[0].changes).toEqual([
      { field: 'title', before: 'Before', after: 'After', truncated: false },
    ]);
    const url = new URL(result.dashboardUrl);
    expect(url.searchParams.get('product')).toBeNull();
    expect(JSON.parse(url.searchParams.get('filters')!)).toEqual({
      transactionUuids: [transactionUuid],
    });
  });

  it('replaces custom function code JWTs and never emits saaSContext', async () => {
    const transactionUuid = crypto.randomUUID();
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [
        auditNode({
          transactionUuid,
          code: AuditEventCode.CustomFunctionCode,
          customFunctionId: 'fn-1',
          beforeState: JSON.stringify({ code: JWT, saaSContext: { secret: 'hidden' } }),
          afterState: JSON.stringify({ code: JWT }),
          additionalContext: JSON.stringify({ sombraId: 'sombra-9', saaSContext: 'hidden' }),
        }),
      ],
      pageInfo: { endCursor: null, hasNextPage: false, hasPreviousPage: false },
    });

    const result = (await getTool().handler({ transactionUuid })) as {
      events: Array<{ before: unknown; after: unknown }>;
    };
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain(JWT);
    expect(serialized).not.toContain('saaSContext');
    expect(serialized).not.toContain('hidden');
    expect(result.events[0].before).toEqual({ codeChanged: true, sombraId: 'sombra-9' });
    expect(result.events[0].after).toEqual({ codeChanged: true, sombraId: 'sombra-9' });
  });

  it('returns a clear not-found payload when the transaction has no events', async () => {
    const transactionUuid = crypto.randomUUID();
    mockGraphql.listAuditEvents.mockResolvedValue({
      nodes: [],
      pageInfo: { endCursor: null, hasNextPage: false, hasPreviousPage: false },
    });

    const result = await getTool().handler({ transactionUuid });

    expect(result).toMatchObject({
      transactionUuid,
      events: [],
      truncatedResponse: false,
    });
    expect((result as { dashboardUrl: string }).dashboardUrl).toContain(
      '/admin/audit-trail?filters=',
    );
  });
});
