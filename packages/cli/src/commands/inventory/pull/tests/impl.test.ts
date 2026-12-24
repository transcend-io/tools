import type fs from 'node:fs';

import { TranscendPullResource } from '@transcend-io/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildContextForTest } from '../../../../lib/tests/helpers/buildContextForTest.js';
import { pull, type PullCommandFlags } from '../impl.js';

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
const OVERLAY_FILE = './bot-branch.yml';

const EXISTING_CONSENT_YAML = `consent-manager:
  webhookHeaders:
    - name: x-transcend-token
      value: <<parameters.consentDeploymentWebhookToken>>
      isSecret: true
  domains:
    - example.com
    - localhost:5173
consent-sites:
  - host: app.example.com
    description: Repo row
    teams: []
    owners:
      - owner@example.com
`;

const OVERLAY_YAML = `consent-sites:
  - host: app.example.com
    teams: []
    owners: []
    attributes:
      - key: mode
        values:
          - report-only
  - host: new.example.com
    teams:
      - platform
    owners:
      - botlabel@example.com
  - host: deleted.example.com
    owners:
      - ghost@example.com
`;

const flags = (overrides: Partial<PullCommandFlags> = {}): PullCommandFlags => ({
  auth: 'api-key',
  file: FILE,
  transcendUrl: 'https://api.transcend.io',
  pageSize: 50,
  skipDatapoints: false,
  skipSubDatapoints: false,
  includeGuessedCategories: false,
  debug: false,
  dryRun: false,
  merge: false,
  ...overrides,
});

describe('inventory pull', () => {
  const writeFileSync = vi.fn();
  const readFileSync = vi.fn();
  const existsSync = vi.fn<(path: string) => boolean>();
  const testFs = { existsSync, readFileSync, writeFileSync } as unknown as typeof fs;

  beforeEach(() => {
    vi.clearAllMocks();
    existsSync.mockImplementation((path) => path === FILE);
    readFileSync.mockReturnValue('vendors:\n  - title: Old\n');
    pullTranscendConfigurationMock.mockResolvedValue({ vendors: [{ title: 'New' }] });
  });

  it('writes the file by default', async () => {
    const context = buildContextForTest({ fs: testFs });
    await pull.call(context, flags());

    expect(writeFileSync).toHaveBeenCalledWith(FILE, 'vendors:\n  - title: New\n');
  });

  it('--dryRun prints a diff and does not write', async () => {
    const context = buildContextForTest({ fs: testFs });
    await pull.call(context, flags({ dryRun: true }));

    expect(writeFileSync).not.toHaveBeenCalled();
    expect(context.stdout).toContain('-  - title: Old');
    expect(context.stdout).toContain('+  - title: New');
    expect(context.stdout).toContain('Nothing was written');
  });

  it('--dryRun reports no changes when the file already matches', async () => {
    readFileSync.mockReturnValue('vendors:\n  - title: New\n');
    const context = buildContextForTest({ fs: testFs });
    await pull.call(context, flags({ dryRun: true }));

    expect(writeFileSync).not.toHaveBeenCalled();
    expect(context.stdout).toContain('No changes to "./transcend.yml".');
  });

  it('--merge keeps sections and rows that were not pulled', async () => {
    readFileSync.mockReturnValue(
      [
        'consent-manager:',
        '  domains:',
        '    - example.com',
        'data-flows:',
        '  - value: repo-only.example.com',
        '    type: HOST',
        '    description: Only in git so far',
        '',
      ].join('\n'),
    );
    pullTranscendConfigurationMock.mockResolvedValue({
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics'] }],
    });
    const context = buildContextForTest({ fs: testFs });

    await pull.call(context, flags({ merge: true }));

    const writtenContents = writeFileSync.mock.calls[0]?.[1] as string;
    expect(writtenContents).toContain('example.com');
    expect(writtenContents).toContain('repo-only.example.com');
    expect(writtenContents).toContain('cdn.example.com');
  });

  it('--merge refuses to clobber an invalid existing file', async () => {
    readFileSync.mockReturnValue('data-flows: not-a-list\n');
    const context = buildContextForTest({ fs: testFs });

    await expect(pull.call(context, flags({ merge: true }))).rejects.toThrow('code 1');
    expect(context.stderr).toContain('Cannot merge the pull');
    expect(writeFileSync).not.toHaveBeenCalled();
  });

  it('--dryRun treats a missing file as empty', async () => {
    existsSync.mockReturnValue(false);
    const context = buildContextForTest({ fs: testFs });
    await pull.call(context, flags({ dryRun: true }));

    expect(readFileSync).not.toHaveBeenCalled();
    expect(context.stdout).toContain('+  - title: New');
  });

  it('--merge preserves parameter tokens and unions consent-site hosts into domains', async () => {
    readFileSync.mockReturnValue(EXISTING_CONSENT_YAML);
    pullTranscendConfigurationMock.mockResolvedValue({
      'consent-sites': [
        {
          host: 'app.example.com',
          description: 'Pulled description must not win',
          owners: ['pulled@example.com'],
        },
        { host: 'new.example.com', owners: [] },
        { host: 'localhost:5174', owners: [] },
      ],
    });
    const context = buildContextForTest({ fs: testFs });

    await pull.call(
      context,
      flags({ merge: true, resources: [TranscendPullResource.ConsentSites] }),
    );

    const writtenContents = writeFileSync.mock.calls[0]?.[1] as string;
    expect(writtenContents).toContain('host: new.example.com');
    expect(writtenContents).toContain('Repo row');
    expect(writtenContents).not.toContain('Pulled description must not win');
    expect(writtenContents).toContain('owner@example.com');
    expect(writtenContents).not.toContain('pulled@example.com');
    // The webhook token parameter survives verbatim, with no sentinel or offline value left.
    expect(writtenContents).toContain('value: <<parameters.consentDeploymentWebhookToken>>');
    expect(writtenContents).not.toContain('__transcend-preserved-parameter-');
    expect(writtenContents).not.toContain('offline-inventory-check');
    // Domains union: new host added, existing ported entry kept, ported site host stripped.
    expect(writtenContents).toContain('- new.example.com');
    expect(writtenContents).toContain('- localhost:5173');
    expect(writtenContents).toMatch(/- localhost$/m);
  });

  it('--overlayFile carries labels, and empty overlay teams and owners do not wipe repo labels', async () => {
    existsSync.mockImplementation((path) => path === FILE || path === OVERLAY_FILE);
    readFileSync.mockImplementation((path) =>
      path === OVERLAY_FILE ? OVERLAY_YAML : EXISTING_CONSENT_YAML,
    );
    pullTranscendConfigurationMock.mockResolvedValue({
      'consent-sites': [
        { host: 'app.example.com', owners: ['pulled@example.com'] },
        { host: 'new.example.com', owners: [] },
      ],
    });
    const context = buildContextForTest({ fs: testFs });

    await pull.call(
      context,
      flags({
        merge: true,
        resources: [TranscendPullResource.ConsentSites],
        overlayFile: OVERLAY_FILE,
      }),
    );

    const writtenContents = writeFileSync.mock.calls[0]?.[1] as string;
    // Empty overlay lists count as unset: the repo owner survives, the pulled one does not win.
    expect(writtenContents).toContain('owner@example.com');
    expect(writtenContents).not.toContain('pulled@example.com');
    // Non-empty overlay labels carry forward onto hosts that survived the pull.
    expect(writtenContents).toContain('- platform');
    expect(writtenContents).toContain('botlabel@example.com');
    expect(writtenContents).toContain('key: mode');
    expect(writtenContents).toContain('report-only');
    // The overlay host that no longer exists is not resurrected.
    expect(writtenContents).not.toContain('deleted.example.com');
    expect(writtenContents).not.toContain('ghost@example.com');
  });

  it('--overlayFile without --merge fails before pulling', async () => {
    existsSync.mockImplementation((path) => path === FILE || path === OVERLAY_FILE);
    readFileSync.mockReturnValue(EXISTING_CONSENT_YAML);
    const context = buildContextForTest({ fs: testFs });

    await pull.call(context, flags({ overlayFile: OVERLAY_FILE }));

    expect(context.process.exitCode).toBe(1);
    expect(pullTranscendConfigurationMock).not.toHaveBeenCalled();
    expect(writeFileSync).not.toHaveBeenCalled();
    expect(context.stderr).toContain('--overlayFile together with --merge');
  });

  it('--overlayFile with a missing overlay file fails before pulling', async () => {
    existsSync.mockImplementation((path) => path === FILE);
    readFileSync.mockReturnValue(EXISTING_CONSENT_YAML);
    const context = buildContextForTest({ fs: testFs });

    await pull.call(
      context,
      flags({
        merge: true,
        resources: [TranscendPullResource.ConsentSites],
        overlayFile: OVERLAY_FILE,
      }),
    );

    expect(context.process.exitCode).toBe(1);
    expect(pullTranscendConfigurationMock).not.toHaveBeenCalled();
    expect(writeFileSync).not.toHaveBeenCalled();
    expect(context.stderr).toContain('overlay file path does not exist');
  });

  it('--overlayFile with empty attributes does not wipe repo attributes', async () => {
    existsSync.mockImplementation((path) => path === FILE || path === OVERLAY_FILE);
    readFileSync.mockImplementation((path) =>
      path === OVERLAY_FILE
        ? 'consent-sites:\n  - host: app.example.com\n    attributes: []\n'
        : 'consent-sites:\n  - host: app.example.com\n    attributes:\n      - key: mode\n        values:\n          - report-only\n',
    );
    pullTranscendConfigurationMock.mockResolvedValue({
      'consent-sites': [{ host: 'app.example.com' }],
    });
    const context = buildContextForTest({ fs: testFs });

    await pull.call(
      context,
      flags({
        merge: true,
        resources: [TranscendPullResource.ConsentSites],
        overlayFile: OVERLAY_FILE,
      }),
    );

    const writtenContents = writeFileSync.mock.calls[0]?.[1] as string;
    expect(writtenContents).toContain('report-only');
  });

  it('--merge writes nothing when the merged result is invalid', async () => {
    readFileSync.mockReturnValue(EXISTING_CONSENT_YAML);
    pullTranscendConfigurationMock.mockResolvedValue({
      'consent-sites': [{ description: 'row without a host' }],
    });
    const context = buildContextForTest({ fs: testFs });

    await expect(
      pull.call(context, flags({ merge: true, resources: [TranscendPullResource.ConsentSites] })),
    ).rejects.toThrow('code 1');
    expect(context.stderr).toContain('Cannot merge the pull into');
    expect(writeFileSync).not.toHaveBeenCalled();
  });

  it('--merge --dryRun with consentSites prints a diff and writes nothing', async () => {
    readFileSync.mockReturnValue(EXISTING_CONSENT_YAML);
    pullTranscendConfigurationMock.mockResolvedValue({
      'consent-sites': [{ host: 'new.example.com', owners: [] }],
    });
    const context = buildContextForTest({ fs: testFs });

    await pull.call(
      context,
      flags({
        merge: true,
        dryRun: true,
        resources: [TranscendPullResource.ConsentSites],
      }),
    );

    expect(writeFileSync).not.toHaveBeenCalled();
    expect(context.stdout).toContain('new.example.com');
    expect(context.stdout).toContain('Nothing was written');
  });

  it('--overlayFile carries labels onto data flow rows matched by value and type', async () => {
    existsSync.mockImplementation((path) => path === FILE || path === OVERLAY_FILE);
    readFileSync.mockImplementation((path) =>
      path === OVERLAY_FILE
        ? [
            'data-flows:',
            '  - value: cdn.example.com',
            '    type: HOST',
            '    teams:',
            '      - platform',
            '    owners: []',
            '  - value: gone.example.com',
            '    type: HOST',
            '    owners:',
            '      - ghost@example.com',
            '',
          ].join('\n')
        : [
            'data-flows:',
            '  - value: cdn.example.com',
            '    type: HOST',
            '    trackingPurposes:',
            '      - Analytics',
            '    owners:',
            '      - repo@example.com',
            '',
          ].join('\n'),
    );
    pullTranscendConfigurationMock.mockResolvedValue({
      'data-flows': [{ value: 'cdn.example.com', type: 'HOST', trackingPurposes: ['Analytics'] }],
    });
    const context = buildContextForTest({ fs: testFs });

    await pull.call(
      context,
      flags({
        merge: true,
        resources: [TranscendPullResource.DataFlows],
        overlayFile: OVERLAY_FILE,
      }),
    );

    const writtenContents = writeFileSync.mock.calls[0]?.[1] as string;
    // Teams carry forward by data flow identity (value and type).
    expect(writtenContents).toContain('- platform');
    // Empty overlay owners count as unset, so the repo owner survives.
    expect(writtenContents).toContain('repo@example.com');
    // Overlay rows with no match in the merged file are ignored.
    expect(writtenContents).not.toContain('gone.example.com');
    expect(writtenContents).not.toContain('ghost@example.com');
  });
});
