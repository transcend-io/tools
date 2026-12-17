import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  fakeWorkerProcess,
  type FakeWorkerProcessHarness,
} from '../../../../lib/tests/helpers/fakeWorkerProcess.js';

const h = vi.hoisted(() => ({
  mLogger: { info: vi.fn(), error: vi.fn() },
  mBuildPlan: vi.fn(),
  mUploadFromPlan: vi.fn(),
  mMakeReceipts: vi.fn(),
  mMakeSchema: vi.fn(),
  mGetFilePrefix: vi.fn((path: string) => path.split('/').pop() ?? path),
  mBuildClient: vi.fn(),
  mCreateSombra: vi.fn(),
}));

vi.mock('../../../../logger.js', () => ({ logger: h.mLogger }));
vi.mock('../upload/index.js', () => ({
  buildInteractiveUploadPreferencePlan: (
    ...args: Parameters<typeof h.mBuildPlan>
  ): ReturnType<typeof h.mBuildPlan> => h.mBuildPlan(...args),
  interactivePreferenceUploaderFromPlan: (
    ...args: Parameters<typeof h.mUploadFromPlan>
  ): ReturnType<typeof h.mUploadFromPlan> => h.mUploadFromPlan(...args),
}));
vi.mock('../artifacts/receipts/index.js', () => ({
  makeReceiptsState: (
    ...args: Parameters<typeof h.mMakeReceipts>
  ): ReturnType<typeof h.mMakeReceipts> => h.mMakeReceipts(...args),
}));
vi.mock('../artifacts/index.js', () => ({
  makeSchemaState: (...args: Parameters<typeof h.mMakeSchema>): ReturnType<typeof h.mMakeSchema> =>
    h.mMakeSchema(...args),
  getFilePrefix: (...args: Parameters<typeof h.mGetFilePrefix>) => h.mGetFilePrefix(...args),
}));
vi.mock('@transcend-io/sdk', () => ({
  buildTranscendGraphQLClient: (
    ...args: Parameters<typeof h.mBuildClient>
  ): ReturnType<typeof h.mBuildClient> => h.mBuildClient(...args),
  createSombraGotInstance: (
    ...args: Parameters<typeof h.mCreateSombra>
  ): ReturnType<typeof h.mCreateSombra> => h.mCreateSombra(...args),
}));
vi.mock('node:fs', () => ({
  mkdirSync: vi.fn(),
  createWriteStream: () => ({
    write: vi.fn(),
    end: vi.fn((cb?: () => void) => {
      cb?.();
    }),
  }),
}));

import { runChild } from '../worker.js';

const taskOptions = {
  auth: 'api-key',
  partition: 'part',
  transcendUrl: 'https://api.transcend.io',
  directory: '/data',
  skipConflictUpdates: false,
  uploadConcurrency: 1,
  uploadLogInterval: 1000,
  maxChunkSize: 25,
  downloadIdentifierConcurrency: 5,
  rateLimitRetryDelay: 1000,
  maxRecordsToReceipt: 50,
  skipWorkflowTriggers: false,
  skipExistingRecordCheck: false,
  isSilent: true,
  dryRun: false,
  attributes: '',
  forceTriggerWorkflows: false,
  schemaFile: '/schema.json',
  receiptsFolder: '/receipts',
} as const;

describe('upload-preferences worker runChild()', () => {
  let workerProcess: FakeWorkerProcessHarness;

  beforeEach(() => {
    workerProcess = fakeWorkerProcess({ workerId: '3' });
    h.mMakeReceipts.mockResolvedValue({});
    h.mMakeSchema.mockResolvedValue({
      getColumnToIdentifier: () => ({ email: { name: 'email', type: 'email' } }),
      state: { getValue: () => [] },
    });
    h.mBuildClient.mockReturnValue({});
    h.mCreateSombra.mockResolvedValue({});
    h.mBuildPlan.mockResolvedValue({ partition: 'part', result: {} });
    h.mUploadFromPlan.mockResolvedValue(undefined);
  });

  afterEach(() => {
    workerProcess.restore();
  });

  it('announces ready and reports progress and success for a task', async () => {
    h.mBuildPlan.mockImplementation(async ({ onProgress }) => {
      onProgress?.({ successTotal: 2, fileTotal: 5, successDelta: 2 });
      return { partition: 'part', result: {} };
    });

    workerProcess.start(runChild);

    expect(workerProcess.send).toHaveBeenCalledWith({ type: 'ready' });

    await workerProcess.dispatch({
      type: 'task',
      payload: { filePath: '/data/file.csv', options: taskOptions },
    });

    const sends = workerProcess.sentMessages();
    expect(sends).toContainEqual({
      type: 'progress',
      payload: { filePath: '/data/file.csv', processed: 2, total: 5 },
    });
    expect(sends).toContainEqual({
      type: 'result',
      payload: expect.objectContaining({
        ok: true,
        filePath: '/data/file.csv',
      }),
    });
  });

  it('reports ok: false when the uploader throws', async () => {
    h.mUploadFromPlan.mockRejectedValue(new Error('upload failed'));

    workerProcess.start(runChild);
    await workerProcess.dispatch({
      type: 'task',
      payload: { filePath: '/data/bad.csv', options: taskOptions },
    });

    expect(workerProcess.sentMessages()).toContainEqual({
      type: 'result',
      payload: expect.objectContaining({
        ok: false,
        filePath: '/data/bad.csv',
      }),
    });
  });

  it('forwards sourceSystem and mergeRecordsOnConflict from task options to the uploader', async () => {
    workerProcess.start(runChild);

    await workerProcess.dispatch({
      type: 'task',
      payload: {
        filePath: '/data/file.csv',
        options: { ...taskOptions, sourceSystem: 'Adobe', mergeRecordsOnConflict: false },
      },
    });

    const lastCall = h.mUploadFromPlan.mock.calls.at(-1);
    expect(lastCall?.[1]).toMatchObject({ sourceSystem: 'Adobe', mergeRecordsOnConflict: false });
  });

  it('exits on shutdown', async () => {
    workerProcess.start(runChild);
    await workerProcess.dispatch({ type: 'shutdown' });
    expect(workerProcess.exit).toHaveBeenCalledWith(0);
  });
});
