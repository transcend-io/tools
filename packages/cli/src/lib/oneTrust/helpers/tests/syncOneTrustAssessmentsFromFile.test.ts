import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { GraphQLClient } from 'graphql-request';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const H = vi.hoisted(() => ({ sync: vi.fn() }));

vi.mock('../syncOneTrustAssessmentToTranscend.js', () => ({
  syncOneTrustAssessmentToTranscend: H.sync,
}));
vi.mock('@transcend-io/type-utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@transcend-io/type-utils')>()),
  decodeCodec: (_codec: unknown, value: { isValid: boolean }) => {
    if (!value.isValid) {
      throw new Error('Failed to decode codec');
    }
    return value;
  },
}));
vi.mock('../../../../logger.js', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

const { syncOneTrustAssessmentsFromFile } = await import('../syncOneTrustAssessmentsFromFile.js');

const transcend = {} as GraphQLClient;

/** Write an assessments file and return its path */
function writeAssessments(isValidByIndex: boolean[]): string {
  const file = join(mkdtempSync(join(tmpdir(), 'one-trust-')), 'assessments.json');
  writeFileSync(file, JSON.stringify(isValidByIndex.map((isValid) => ({ isValid }))));
  return file;
}

describe('syncOneTrustAssessmentsFromFile', () => {
  beforeEach(() => {
    H.sync.mockReset();
    H.sync.mockResolvedValue(true);
  });

  it('resolves when every assessment syncs', async () => {
    await syncOneTrustAssessmentsFromFile({ transcend, file: writeAssessments([true, true]) });
    expect(H.sync).toHaveBeenCalledTimes(2);
  });

  it('continues after an invalid assessment and then rejects', async () => {
    await expect(
      syncOneTrustAssessmentsFromFile({ transcend, file: writeAssessments([false, true, true]) }),
    ).rejects.toThrow('Failed to sync 1 of 3 assessments');
    expect(H.sync).toHaveBeenCalledTimes(2);
  });

  it('rejects when the backend refuses an assessment', async () => {
    H.sync.mockResolvedValueOnce(false);
    await expect(
      syncOneTrustAssessmentsFromFile({ transcend, file: writeAssessments([true, true]) }),
    ).rejects.toThrow('Failed to sync 1 of 2 assessments');
    expect(H.sync).toHaveBeenCalledTimes(2);
  });
});
