import type fs from 'node:fs';

import { TranscendPullResource } from '@transcend-io/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildContextForTest } from '../../../../lib/tests/helpers/buildContextForTest.js';
import { CONSENT_AS_CODE_PULL_RESOURCES, init, type ConsentInitCommandFlags } from '../impl.js';

const pullTranscendConfigurationMock = vi.hoisted(() => vi.fn());

vi.mock('@transcend-io/sdk', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@transcend-io/sdk')>();
  return {
    ...actual,
    buildTranscendGraphQLClient: vi.fn(() => ({})),
    pullTranscendConfiguration: pullTranscendConfigurationMock,
  };
});

const FILE = './transcend.yml';

const flags = (overrides: Partial<ConsentInitCommandFlags> = {}): ConsentInitCommandFlags => ({
  auth: 'api-key',
  file: FILE,
  transcendUrl: 'https://api.transcend.io',
  pageSize: 50,
  debug: false,
  force: false,
  ...overrides,
});

describe('consent init', () => {
  const writeFileSync = vi.fn();
  const existsSync = vi.fn<(path: string) => boolean>();
  const testFs = { existsSync, writeFileSync } as unknown as typeof fs;

  beforeEach(() => {
    vi.clearAllMocks();
    existsSync.mockImplementation((path) => path === FILE);
    pullTranscendConfigurationMock.mockResolvedValue({
      'consent-manager': { id: 'cm-1' },
    });
  });

  it('pulls consent resources and writes the file', async () => {
    existsSync.mockReturnValue(false);
    const context = buildContextForTest({
      fs: testFs,
      env: { DEVELOPMENT_MODE_VALIDATE_ONLY: 'false' },
    });

    await init.call(context, flags());

    expect(pullTranscendConfigurationMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        resources: CONSENT_AS_CODE_PULL_RESOURCES,
        dataSiloIds: [],
        integrationNames: [],
        pageSize: 50,
      }),
    );
    expect(CONSENT_AS_CODE_PULL_RESOURCES).toEqual([
      TranscendPullResource.ConsentManager,
      TranscendPullResource.ConsentSites,
      TranscendPullResource.DataFlows,
      TranscendPullResource.Cookies,
      TranscendPullResource.Purposes,
    ]);
    expect(writeFileSync).toHaveBeenCalledWith(FILE, expect.stringContaining('consent-manager'));
    expect(context.stdout).toContain('Next steps');
    expect(context.stdout).toContain('transcend inventory push');
    expect(context.stdout).toContain('transcend consent deploy');
  });

  it('refuses to overwrite unless --force', async () => {
    existsSync.mockReturnValue(true);
    const context = buildContextForTest({
      fs: testFs,
      env: { DEVELOPMENT_MODE_VALIDATE_ONLY: 'false' },
    });

    await expect(init.call(context, flags())).rejects.toMatchObject({ code: 1 });
    expect(pullTranscendConfigurationMock).not.toHaveBeenCalled();
    expect(writeFileSync).not.toHaveBeenCalled();
  });

  it('overwrites when --force is set', async () => {
    const context = buildContextForTest({
      fs: testFs,
      env: { DEVELOPMENT_MODE_VALIDATE_ONLY: 'false' },
    });

    await init.call(context, flags({ force: true }));

    expect(writeFileSync).toHaveBeenCalled();
  });

  it('rejects a file of API keys', async () => {
    const context = buildContextForTest({
      fs: {
        ...testFs,
        existsSync: (path: string) => path === './keys.json' || path === FILE,
        readFileSync: (() =>
          JSON.stringify([
            { organizationName: 'Org A', organizationId: 'org-a', apiKey: 'key-a' },
          ])) as unknown as typeof fs.readFileSync,
      } as unknown as typeof fs,
      env: { DEVELOPMENT_MODE_VALIDATE_ONLY: 'false' },
    });

    await expect(init.call(context, flags({ auth: './keys.json' }))).rejects.toMatchObject({
      code: 1,
    });
    expect(pullTranscendConfigurationMock).not.toHaveBeenCalled();
  });
});
