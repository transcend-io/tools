import type { PreferenceQueryResponseItem } from '@transcend-io/privacy-types';
import { getPreferencesForIdentifiers } from '@transcend-io/sdk';
import type { Got } from 'got';
/* eslint-disable @typescript-eslint/no-explicit-any,@typescript-eslint/no-unused-vars,require-await */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Hoisted shared spies / fakes
const H = vi.hoisted(() => ({
  loggerSpies: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
  // Capture map options for assertions
  mapOpts: { current: undefined as unknown },
  // Decode result stub
  makeDecodeResult: (nodes: PreferenceQueryResponseItem[]) => ({ nodes }),
}));

/** Mock external deps BEFORE SUT import */
vi.mock('../../../logger.js', () => ({
  logger: H.loggerSpies,
}));

// Keep colors stable
vi.mock('colors', () => ({
  default: {
    yellow: (s: string) => s,
    green: (s: string) => s,
  },
  yellow: (s: string) => s,
  green: (s: string) => s,
}));

// Intercept bluebird.map to capture concurrency and still execute
vi.mock('@transcend-io/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@transcend-io/utils')>()),
  map: vi.fn(async (arr: unknown[], mapper: (x: unknown) => unknown, opts) => {
    H.mapOpts.current = opts;
    const results = [];
    for (const a of arr) {
      // run sequentially for determinism

      results.push(await mapper(a));
    }
    return results;
  }),
}));

// decodeCodec should just return what we expect to consume
vi.mock('@transcend-io/type-utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@transcend-io/type-utils')>();

  return {
    ...actual,
    decodeCodec: vi.fn((_codec, raw) => raw),
  };
});

// withTransientRetry should invoke the provided fn and return its result,
// but we still want to see that it's being called.
const withRetrySpy = vi.fn(async (name: string, fn: () => Promise<any>, _opts?: any) => fn());

vi.mock('../../../../../sdk/src/api/withTransientRetry.js', () => ({
  withTransientRetry: (name: string, fn: unknown, opts?: unknown) =>
    // @ts-expect-error test-only
    withRetrySpy(name, fn, opts),
}));

describe('getPreferencesForIdentifiers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it(
    'chunks identifiers into groups of 100, calls the API per group, ' +
      'aggregates nodes, and reports progress via onProgress (skipLogging=true skips completion info log)',
    async () => {
      // Build 250 identifiers -> 3 groups: 100, 100, 50
      const identifiers = Array.from({ length: 250 }, (_, i) => ({
        value: `user-${i + 1}@ex.com`,
        name: 'email',
      }));

      // Fake Got client with post().json() chain that returns a result based on the requested group
      const postMock = vi.fn(
        (
          _url: string,
          {
            json,
          }: {
            /** JSON */
            json: {
              /** filter */
              filter: {
                /** identifiers */
                identifiers: {
                  /** Identifier value */
                  value: string;
                  /** Identifier name */
                  name: string;
                }[];
              };
              /** Limit */
              limit: number;
            };
          },
        ) => {
          const group = json.filter.identifiers;
          // Return nodes based on the input group for easy assertions
          const nodes: PreferenceQueryResponseItem[] = group.map((g: any, idx: number) => ({
            partition: 'p0',
            consentManagement: {},
            purposes: [],
            timestamp: new Date(1700000000000 + idx).toISOString(),
            system: {
              updatedAt: new Date(1700000000000 + idx).toISOString(),
              decryptionStatus: 'DECRYPTED',
            },
          }));
          const raw = H.makeDecodeResult(nodes);
          return {
            json: async () => raw,
          };
        },
      );

      const sombra = { post: postMock } as unknown as Got;
      const onProgress = vi.fn();

      const out = await getPreferencesForIdentifiers(sombra, {
        identifiers,
        partitionKey: 'p0',
        skipLogging: true, // avoid completion logger.info
        concurrency: 7,
        logger: H.loggerSpies,
        onProgress,
      });

      // Expect 3 calls (100 + 100 + 50)
      expect(postMock).toHaveBeenCalledTimes(3);

      // Validate each call's payload
      const call1Json = postMock.mock.calls[0][1].json;
      const call2Json = postMock.mock.calls[1][1].json;
      const call3Json = postMock.mock.calls[2][1].json;

      expect(call1Json.limit).toBe(100);
      expect(call1Json.filter.identifiers).toHaveLength(100);
      expect(call1Json.filter.identifiers[0].value).toBe('user-1@ex.com');
      expect(call1Json.filter.identifiers[0].name).toBe('email');
      expect(call1Json.filter.identifiers[99].value).toBe('user-100@ex.com');

      expect(call2Json.limit).toBe(100);
      expect(call2Json.filter.identifiers).toHaveLength(100);
      expect(call2Json.filter.identifiers[0].value).toBe('user-101@ex.com');
      expect(call2Json.filter.identifiers[99].value).toBe('user-200@ex.com');

      expect(call3Json.limit).toBe(50);
      expect(call3Json.filter.identifiers).toHaveLength(50);
      expect(call3Json.filter.identifiers[0].value).toBe('user-201@ex.com');
      expect(call3Json.filter.identifiers[49].value).toBe('user-250@ex.com');

      // Decode/aggregate result length should be 250
      expect(out).toHaveLength(250);
      expect(out).toHaveLength(250);

      // onProgress after each group (SDK reports completed count vs total identifiers)
      expect(onProgress).toHaveBeenCalledTimes(3);
      expect(onProgress.mock.calls).toEqual([
        [100, 250],
        [200, 250],
        [250, 250],
      ]);

      // Logger.info only at the end when !skipLogging, so not in this test
      expect(H.loggerSpies.info).not.toHaveBeenCalled();

      // Concurrency plumbing preserved
      // @ts-expect-error test-only capture
      expect(H.mapOpts.current?.concurrency).toBe(7);

      // Ensure wrapper was used for each group
      expect(withRetrySpy).toHaveBeenCalledTimes(3);
    },
  );

  it('logs completion when skipLogging=false and invokes onProgress per group', async () => {
    const identifiers = Array.from({ length: 5 }, (_, i) => ({
      value: `u${i + 1}`,
      name: 'test-id',
    }));

    const postMock = vi.fn(
      (
        _url: string,
        {
          json,
        }: {
          /** JSON */
          json: {
            /** Filter */
            filter: {
              /** Identifier values */
              identifiers: {
                /** Identifier value */
                value: string;
                /** Identifier name */
                name: string;
              }[];
            };
            /** Limit */
            limit: number;
          };
        },
      ) => {
        const nodes: PreferenceQueryResponseItem[] = json.filter.identifiers.map((g: any) => ({
          timestamp: new Date().toISOString(),
          system: {
            updatedAt: new Date().toISOString(),
            decryptionStatus: 'DECRYPTED',
          },
          partition: 'pA',
          consentManagement: {},
          purposes: [],
        }));
        const raw = H.makeDecodeResult(nodes);
        return {
          json: async () => raw,
        };
      },
    );

    const sombra = { post: postMock } as unknown as Got;
    const onProgress = vi.fn();
    const out = await getPreferencesForIdentifiers(sombra, {
      identifiers,
      partitionKey: 'pA',
      skipLogging: false,
      concurrency: 2,
      logger: H.loggerSpies,
      onProgress,
    });

    expect(out).toHaveLength(5);
    expect(onProgress).toHaveBeenCalledTimes(1);
    expect(onProgress).toHaveBeenCalledWith(5, 5);

    // Completion info log called once
    expect(H.loggerSpies.info).toHaveBeenCalledTimes(1);
    expect(String(H.loggerSpies.info.mock.calls[0][0])).toContain('Completed download in');
  });

  it('splits a group when the API returns a validation error, then skips a singleton that still fails', async () => {
    const identifiers = [{ value: 'bad' }, { value: 'good' }];

    let callCount = 0;
    const postMock = vi.fn(() => {
      callCount += 1;
      if (callCount <= 2) {
        return {
          json: async () => {
            throw new Error('did not pass validation');
          },
        };
      }
      const raw = H.makeDecodeResult([
        {
          partition: 'pA',
          consentManagement: {},
          purposes: [],
          timestamp: new Date().toISOString(),
          system: {
            updatedAt: new Date().toISOString(),
            decryptionStatus: 'DECRYPTED',
          },
        },
      ]);
      return { json: async () => raw };
    });

    const sombra = { post: postMock } as unknown as Got;
    const out = await getPreferencesForIdentifiers(sombra, {
      identifiers,
      partitionKey: 'pA',
      skipLogging: true,
      logger: H.loggerSpies,
    });

    expect(postMock).toHaveBeenCalledTimes(3);
    expect(out).toHaveLength(1);
    expect(H.loggerSpies.warn).toHaveBeenCalled();
  });
});
/* eslint-enable @typescript-eslint/no-explicit-any,@typescript-eslint/no-unused-vars,require-await */
