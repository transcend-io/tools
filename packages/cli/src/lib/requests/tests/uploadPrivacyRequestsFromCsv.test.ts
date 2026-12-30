import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

const H = vi.hoisted(() => ({
  submit: vi.fn(),
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock('@transcend-io/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@transcend-io/sdk')>()),
  buildTranscendGraphQLClient: vi.fn(() => ({})),
  createSombraGotInstance: vi.fn(async () => ({})),
  fetchAllRequestAttributeKeys: vi.fn(async () => []),
}));
vi.mock('../../../logger.js', () => ({ logger: H.logger }));
vi.mock('../mapCsvColumnsToApi.js', () => ({ mapCsvColumnsToApi: vi.fn(async () => ({})) }));
vi.mock('../mapColumnsToIdentifiers.js', () => ({
  mapColumnsToIdentifiers: vi.fn(async () => ({})),
}));
vi.mock('../mapRequestEnumValues.js', () => ({ mapRequestEnumValues: vi.fn(async () => {}) }));
vi.mock('../mapCsvRowsToRequestInputs.js', () => ({
  mapCsvRowsToRequestInputs: (rows: Record<string, string>[]) => rows.map((row) => [row, row]),
}));
vi.mock('../submitPrivacyRequest.js', () => ({ submitPrivacyRequest: H.submit }));

const { uploadPrivacyRequestsFromCsv } = await import('../uploadPrivacyRequestsFromCsv.js');

describe('uploadPrivacyRequestsFromCsv', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('prints the reason for each failed row without the response body', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'request-upload-'));
    const file = join(directory, 'requests.csv');
    const rows = Array.from({ length: 12 }, (_, i) => `user-${i}@example.com`);
    writeFileSync(file, `email\n${rows.join('\n')}\n`);
    H.submit.mockRejectedValue(
      Object.assign(new Error('Response code 400'), {
        response: { body: 'user-0@example.com is not valid' },
      }),
    );
    const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);

    await uploadPrivacyRequestsFromCsv({
      cacheFilepath: join(directory, 'cache.json'),
      requestReceiptFolder: directory,
      file,
      auth: 'key',
      skipFilterStep: true,
    });

    const output = H.logger.error.mock.calls.flat().join('\n');
    expect(output).toContain('row:0: Response code 400');
    expect(output).toContain('...and 2 more');
    expect(output).not.toContain('@example.com');
    expect(exit).toHaveBeenCalledWith(1);
  });
});
