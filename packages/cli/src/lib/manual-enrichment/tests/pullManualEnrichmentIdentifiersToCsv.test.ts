import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

vi.mock('@transcend-io/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@transcend-io/sdk')>()),
  buildTranscendGraphQLClient: vi.fn(() => ({})),
  createSombraGotInstance: vi.fn(async () => ({})),
  validateSombraVersion: vi.fn(async () => undefined),
  fetchAllRequestIdentifiers: vi.fn(async () => []),
  fetchAllRequestEnrichers: vi.fn(
    async (
      _client: unknown,
      {
        filterBy,
      }: {
        /** Filter options */
        filterBy: {
          /** Request to read enrichers for */
          requestId: string;
        };
      },
    ) => [{ status: filterBy.requestId === 'req-manual' ? 'ACTION_REQUIRED' : 'RESOLVED' }],
  ),
}));
vi.mock('../../graphql/index.js', () => ({
  fetchAllRequests: vi.fn(async () => [
    { id: 'req-manual', attributeValues: [] },
    { id: 'req-automatic', attributeValues: [] },
  ]),
}));

const { pullManualEnrichmentIdentifiersToCsv } =
  await import('../pullManualEnrichmentIdentifiersToCsv.js');

describe('pullManualEnrichmentIdentifiersToCsv', () => {
  it('saves only the requests that wait for manual enrichment', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'manual-enrichment-')), 'requests.csv');

    const saved = await pullManualEnrichmentIdentifiersToCsv({ file, auth: 'key' });

    expect(saved.map(({ id }) => id)).toEqual(['req-manual']);
    expect(readFileSync(file, 'utf8')).not.toContain('req-automatic');
  });
});
