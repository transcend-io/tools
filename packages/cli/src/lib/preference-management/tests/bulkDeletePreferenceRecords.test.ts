import type { Got } from 'got';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { logger } from '../../../logger.js';
import { bulkDeletePreferenceRecordsFromRows } from '../bulkDeletePreferenceRecords.js';

const RATE_LIMIT_WINDOW_MS = 60_000;

describe('bulkDeletePreferenceRecordsFromRows', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /**
   * Delete one row against a stubbed API
   *
   * @param respond - Stubbed API response
   * @returns Failed deletions
   */
  async function deleteOneRow(respond: () => Promise<unknown>): Promise<unknown> {
    const sombra = { post: () => ({ json: respond }) } as unknown as Pick<Got, 'post'>;
    const result = bulkDeletePreferenceRecordsFromRows(sombra, {
      partition: 'part-1',
      anchorIdentifiers: [{ name: 'email', value: 'user@example.com' }],
      timestamp: new Date(),
      maxItemsInChunk: 10,
      maxConcurrency: 10,
      logger,
    });
    await vi.runAllTimersAsync();
    return result;
  }

  it('retries until the one-minute rate limit resets', async () => {
    const start = Date.now();
    const respond = vi.fn(async () => {
      if (Date.now() - start < RATE_LIMIT_WINDOW_MS) {
        throw new Error('Response code 429 (Too Many Requests)');
      }
      return { records: [{ success: true }], failures: [] };
    });

    await expect(deleteOneRow(respond)).resolves.toEqual([]);
  });

  it('returns the row as failed without a retry when the error is not transient', async () => {
    const respond = vi.fn(async () => {
      throw new Error('Response code 400 (Bad Request)');
    });

    await expect(deleteOneRow(respond)).resolves.toEqual([
      expect.objectContaining({
        value: 'user@example.com',
        error: expect.stringContaining('400'),
      }),
    ]);
    expect(respond).toHaveBeenCalledTimes(1);
  });
});
