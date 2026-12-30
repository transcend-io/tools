import { beforeEach, describe, expect, it, vi } from 'vitest';

const H = vi.hoisted(() => ({
  fetchRequestDataSilo: vi.fn(),
  makeGraphQLRequest: vi.fn(),
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock('@transcend-io/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@transcend-io/sdk')>()),
  buildTranscendGraphQLClient: vi.fn(() => ({})),
  fetchRequestDataSilo: H.fetchRequestDataSilo,
  makeGraphQLRequest: H.makeGraphQLRequest,
}));
vi.mock('../../../logger.js', () => ({ logger: H.logger }));

const { markRequestDataSiloIdsCompleted } = await import('../markRequestDataSiloIdsCompleted.js');

const options = { requestIds: ['req-1', 'req-2'], auth: 'key', dataSiloId: 'silo-1' };

describe('markRequestDataSiloIdsCompleted', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    H.fetchRequestDataSilo.mockResolvedValue({ id: 'job-1' });
    H.makeGraphQLRequest.mockResolvedValue({ success: true });
  });

  it('skips a request with no job on the data silo and completes the rest', async () => {
    H.fetchRequestDataSilo.mockRejectedValueOnce(
      new Error('Failed to find RequestDataSilo with requestId:req-1,dataSiloId:silo-1'),
    );

    await expect(markRequestDataSiloIdsCompleted(options)).resolves.toBe(1);

    expect(H.makeGraphQLRequest).toHaveBeenCalledTimes(1);
    expect(H.logger.warn).toHaveBeenCalledWith(expect.stringContaining('req-1'));
  });

  it('throws other errors', async () => {
    H.fetchRequestDataSilo.mockRejectedValueOnce(new Error('Forbidden'));

    await expect(markRequestDataSiloIdsCompleted(options)).rejects.toThrow('Forbidden');
  });
});
