import type { Got } from 'got';
import { describe, expect, it, vi } from 'vitest';

import { enrichPrivacyRequest } from '../enrichPrivacyRequest.js';

function sombraThatFails(error: Error): Pick<Got, 'post'> {
  return {
    post: vi.fn(() => ({ json: () => Promise.reject(error) })),
  } as unknown as Pick<Got, 'post'>;
}

describe('enrichPrivacyRequest', () => {
  it('throws the original error when the request got no response', async () => {
    const sombra = sombraThatFails(new Error('connect ECONNREFUSED'));

    await expect(
      enrichPrivacyRequest(sombra, { id: 'req-1', email: 'user@example.com' }, 'enricher-1'),
    ).rejects.toThrow('connect ECONNREFUSED');
  });

  it('skips a request that is no longer enriching', async () => {
    const sombra = sombraThatFails(
      Object.assign(new Error('Bad request'), {
        response: { body: 'Cannot update a resolved RequestEnricher' },
      }),
    );

    await expect(
      enrichPrivacyRequest(sombra, { id: 'req-1', email: 'user@example.com' }, 'enricher-1'),
    ).resolves.toBe(false);
  });
});
