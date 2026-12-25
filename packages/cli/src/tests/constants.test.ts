import { describe, expect, it } from 'vitest';

import { FATAL_BATCH_STATUSES, RETRYABLE_BATCH_STATUSES } from '../constants.js';

describe('batch status sets', () => {
  it('503 is retried in place', () => {
    expect(RETRYABLE_BATCH_STATUSES.has(503)).toBe(true);
  });

  it('401 and 403 are fatal and not retryable', () => {
    expect(FATAL_BATCH_STATUSES.has(401)).toBe(true);
    expect(FATAL_BATCH_STATUSES.has(403)).toBe(true);
    expect(RETRYABLE_BATCH_STATUSES.has(401)).toBe(false);
    expect(RETRYABLE_BATCH_STATUSES.has(403)).toBe(false);
  });
});
