import type { PreferenceUpdateItem } from '@transcend-io/privacy-types';
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

const h = vi.hoisted(() => ({
  uploadChunkWithSplit: vi.fn(),
  buildPendingUpdates: vi.fn(),
}));

vi.mock('@transcend-io/sdk', () => ({
  uploadChunkWithSplit: (
    ...args: Parameters<typeof h.uploadChunkWithSplit>
  ): ReturnType<typeof h.uploadChunkWithSplit> => h.uploadChunkWithSplit(...args),
  buildPendingUpdates: (
    ...args: Parameters<typeof h.buildPendingUpdates>
  ): ReturnType<typeof h.buildPendingUpdates> => h.buildPendingUpdates(...args),
}));

import type { PreferenceReceiptsInterface } from '../../artifacts/receipts/index.js';
import type { InteractiveUploadPreferencePlan } from '../buildInteractiveUploadPreferencePlan.js';
import {
  FatalPreferenceUploadError,
  interactivePreferenceUploaderFromPlan,
} from '../interactivePreferenceUploaderFromPlan.js';

const mkUpdate = (userId: string, email?: string): PreferenceUpdateItem =>
  ({
    identifiers: email ? [{ name: 'email', value: email }] : undefined,
    purposes: [],
  }) as unknown as PreferenceUpdateItem;

const mkPlan = (
  pending: Record<string, PreferenceUpdateItem>,
): InteractiveUploadPreferencePlan => ({
  file: '/tmp/test.csv',
  partition: 'part-1',
  parsedAttributes: [],
  references: {
    purposes: [],
    preferenceTopics: [],
    identifiers: [],
  },
  result: {
    pendingSafeUpdates: {
      ...pending,
    } as unknown as InteractiveUploadPreferencePlan['result']['pendingSafeUpdates'],
    pendingConflictUpdates: {},
    skippedUpdates: {},
  },
  schema: {
    timestampColumn: 'timestamp',
    columnToPurposeName: {},
    columnToIdentifier: {},
    columnToMetadata: {},
  },
});

const mkReceipts = (
  overrides: Partial<{
    successful: Record<string, true>;
    failing: Record<string, unknown>;
  }> = {},
): PreferenceReceiptsInterface => {
  let successful = overrides.successful ?? {};
  let failing = (overrides.failing ?? {}) as Record<string, unknown>;
  let pending = {} as Record<string, PreferenceUpdateItem>;

  return {
    receiptsFilepath: '/tmp/receipts.json',
    getSuccessful: () => successful,
    getFailing: () => failing as never,
    getPending: () => pending,
    setPending: vi.fn(async (next) => {
      pending = next;
    }),
    setSuccessful: vi.fn(async (next) => {
      successful = next;
    }),
    setFailing: vi.fn(async (next) => {
      failing = next;
    }),
    setPendingSafe: vi.fn(),
    setPendingConflict: vi.fn(),
    setSkipped: vi.fn(),
    resetPending: vi.fn(),
  };
};

describe('interactivePreferenceUploaderFromPlan', () => {
  const sombra = {
    put: vi.fn(() => ({ json: vi.fn().mockResolvedValue({}) })),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    h.buildPendingUpdates.mockImplementation(
      ({ safe }: { safe: Record<string, PreferenceUpdateItem> }) => ({
        ...safe,
      }),
    );
    h.uploadChunkWithSplit.mockImplementation(
      async (
        entries: Array<[string, PreferenceUpdateItem]>,
        _deps: unknown,
        callbacks: {
          onSuccess: (e: Array<[string, PreferenceUpdateItem]>) => Promise<void>;
        },
      ) => {
        await callbacks.onSuccess(entries);
      },
    );
  });

  it('dry run seeds pending and skips network uploads', async () => {
    const receipts = mkReceipts();
    const plan = mkPlan({ u1: mkUpdate('u1') });

    await interactivePreferenceUploaderFromPlan(plan, {
      receipts,
      sombra: sombra as never,
      dryRun: true,
    });

    expect(receipts.setPending).toHaveBeenCalled();
    expect(h.uploadChunkWithSplit).not.toHaveBeenCalled();
    expect(sombra.put).not.toHaveBeenCalled();
  });

  it('forwards sourceSystem and mergeRecordsOnConflict to buildPendingUpdates', async () => {
    const receipts = mkReceipts();
    const plan = mkPlan({ u1: mkUpdate('u1') });

    await interactivePreferenceUploaderFromPlan(plan, {
      receipts,
      sombra: sombra as never,
      dryRun: true,
      sourceSystem: 'Adobe',
      mergeRecordsOnConflict: false,
    });

    expect(h.buildPendingUpdates).toHaveBeenCalledWith(
      expect.objectContaining({ sourceSystem: 'Adobe', mergeRecordsOnConflict: false }),
    );
  });

  it('skips rows already marked successful on resume', async () => {
    const receipts = mkReceipts({ successful: { done: true } });
    const plan = mkPlan({
      done: mkUpdate('done'),
      todo: mkUpdate('todo'),
    });

    await interactivePreferenceUploaderFromPlan(plan, {
      receipts,
      sombra: sombra as never,
      maxChunkSize: 25,
    });

    expect(h.uploadChunkWithSplit).toHaveBeenCalledTimes(1);
    const uploadedEntries = (h.uploadChunkWithSplit as Mock).mock.calls[0]?.[0] as Array<
      [string, PreferenceUpdateItem]
    >;
    expect(uploadedEntries.map(([id]) => id)).toEqual(['todo']);
  });

  it('rejects emails missing @ before upload', async () => {
    const receipts = mkReceipts();
    const plan = mkPlan({
      bad: mkUpdate('bad', 'not-an-email'),
    });

    await interactivePreferenceUploaderFromPlan(plan, {
      receipts,
      sombra: sombra as never,
    });

    expect(h.uploadChunkWithSplit).not.toHaveBeenCalled();
    expect(receipts.setFailing).toHaveBeenCalled();
    const failingArg = (receipts.setFailing as Mock).mock.calls.at(-1)?.[0] as Record<
      string,
      { error: string }
    >;
    expect(failingArg.bad?.error).toContain('missing @');
  });

  it('rejects emails containing a slash before upload', async () => {
    const receipts = mkReceipts();
    const plan = mkPlan({
      bad: mkUpdate('bad', 'a/b@example.com'),
    });

    await interactivePreferenceUploaderFromPlan(plan, {
      receipts,
      sombra: sombra as never,
    });

    expect(h.uploadChunkWithSplit).not.toHaveBeenCalled();
    const failingArg = (receipts.setFailing as Mock).mock.calls.at(-1)?.[0] as Record<
      string,
      { error: string }
    >;
    expect(failingArg.bad?.error).toContain('slash');
  });

  it('uploads in chunks according to maxChunkSize', async () => {
    const receipts = mkReceipts();
    const plan = mkPlan({
      a: mkUpdate('a'),
      b: mkUpdate('b'),
      c: mkUpdate('c'),
    });

    await interactivePreferenceUploaderFromPlan(plan, {
      receipts,
      sombra: sombra as never,
      maxChunkSize: 2,
      uploadConcurrency: 1,
    });

    expect(h.uploadChunkWithSplit).toHaveBeenCalledTimes(2);
    const chunkSizes = (h.uploadChunkWithSplit as Mock).mock.calls.map(
      (call) => (call[0] as Array<[string, PreferenceUpdateItem]>).length,
    );
    expect(chunkSizes.sort()).toEqual([1, 2]);
  });

  it('throws FatalPreferenceUploadError and skips later chunks after fatal 403', async () => {
    const receipts = mkReceipts();
    const plan = mkPlan({
      a: mkUpdate('a'),
      b: mkUpdate('b'),
      c: mkUpdate('c'),
    });

    let call = 0;
    h.uploadChunkWithSplit.mockImplementation(
      async (
        entries: Array<[string, PreferenceUpdateItem]>,
        _deps: unknown,
        callbacks: {
          onFailureBatch: (e: Array<[string, PreferenceUpdateItem]>, err: unknown) => Promise<void>;
        },
      ) => {
        call += 1;
        if (call === 1) {
          await callbacks.onFailureBatch(entries, {
            response: { statusCode: 403 },
            message: 'forbidden',
          });
        }
      },
    );

    await expect(
      interactivePreferenceUploaderFromPlan(plan, {
        receipts,
        sombra: sombra as never,
        maxChunkSize: 1,
        uploadConcurrency: 1,
      }),
    ).rejects.toBeInstanceOf(FatalPreferenceUploadError);

    expect(h.uploadChunkWithSplit).toHaveBeenCalledTimes(1);
    const lastFailing = (receipts.setFailing as Mock).mock.calls.at(-1)?.[0] as Record<
      string,
      { error: string }
    >;
    expect(lastFailing.a?.error).toBe('forbidden');
  });
});
