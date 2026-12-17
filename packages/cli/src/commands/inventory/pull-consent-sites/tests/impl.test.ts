import type fs from 'node:fs';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildContextForTest } from '../../../../lib/tests/helpers/buildContextForTest.js';
import { pullConsentSites, type PullConsentSitesCommandFlags } from '../impl.js';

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

const EXISTING_YAML = `consent-manager:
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
  - host: gone.example.com
    owners:
      - gone@example.com
`;

const OVERLAY_YAML = `consent-sites:
  - host: app.example.com
    teams:
      - repo-team
  - host: new.example.com
    teams:
      - platform
    owners:
      - botlabel@example.com
    attributes:
      - key: mode
        values:
          - report-only
  - host: deleted.example.com
    owners:
      - ghost@example.com
`;

function buildContext(files: Record<string, string>): {
  context: ReturnType<typeof buildContextForTest>;
  written: Map<string, string>;
} {
  const written = new Map<string, string>();
  const testFs = {
    existsSync: (path: string) => path in files || written.has(path),
    readFileSync: (path: string) => files[path] ?? written.get(path),
    writeFileSync: (path: string, contents: string) => {
      written.set(path, contents);
    },
  } as unknown as typeof fs;
  const context = buildContextForTest({ fs: testFs });
  // The fake process inherits `exitCode` from the real process, which earlier tests may
  // have set to 1. Start each case from a clean slate.
  context.process.exitCode = undefined;
  return { context, written };
}

const flags = (
  overrides: Partial<PullConsentSitesCommandFlags> = {},
): PullConsentSitesCommandFlags => ({
  auth: 'api-key',
  file: FILE,
  transcendUrl: 'https://api.transcend.io',
  dryRun: false,
  ...overrides,
});

describe('inventory pull-consent-sites', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pullTranscendConfigurationMock.mockResolvedValue({
      'consent-sites': [
        {
          host: 'app.example.com',
          description: 'Pulled description must not win',
          owners: ['pulled@example.com'],
        },
        { host: 'new.example.com', site: 'New site', owners: [] },
        { host: 'localhost:5173', owners: [] },
      ],
    });
  });

  it('adds new hosts, keeps repo labels, unions domains, and restores parameters', async () => {
    const { context, written } = buildContext({ [FILE]: EXISTING_YAML });

    await pullConsentSites.call(context, flags());

    expect(context.process.exitCode).toBeUndefined();
    const contents = written.get(FILE);
    expect(contents).toBeDefined();
    // New pulled host is added; repo-only host stays.
    expect(contents).toContain('host: new.example.com');
    expect(contents).toContain('host: gone.example.com');
    // Repo row wins over the pull.
    expect(contents).toContain('Repo row');
    expect(contents).not.toContain('Pulled description must not win');
    expect(contents).toContain('owner@example.com');
    expect(contents).not.toContain('pulled@example.com');
    // The webhook token parameter survives verbatim, with no sentinel or offline value left.
    expect(contents).toContain('value: <<parameters.consentDeploymentWebhookToken>>');
    expect(contents).not.toContain('__transcend-preserved-parameter-');
    expect(contents).not.toContain('offline-check');
    // Domains union: new host added, existing ported entry kept, and the ported site host
    // unions in stripped, as bare localhost.
    expect(contents).toContain('- new.example.com');
    expect(contents).toContain('- localhost:5173');
    expect(contents).toMatch(/- localhost$/m);
  });

  it('carries teams, owners, and attributes from the overlay file for surviving hosts only', async () => {
    const { context, written } = buildContext({
      [FILE]: EXISTING_YAML,
      [OVERLAY_FILE]: OVERLAY_YAML,
    });

    await pullConsentSites.call(context, flags({ overlayFile: OVERLAY_FILE }));

    expect(context.process.exitCode).toBeUndefined();
    const contents = written.get(FILE);
    expect(contents).toContain('- repo-team');
    expect(contents).toContain('- platform');
    expect(contents).toContain('botlabel@example.com');
    expect(contents).toContain('key: mode');
    expect(contents).toContain('report-only');
    // The overlay host that no longer exists is not resurrected.
    expect(contents).not.toContain('deleted.example.com');
    expect(contents).not.toContain('ghost@example.com');
  });

  it('exits non-zero and writes nothing when the pull fails', async () => {
    pullTranscendConfigurationMock.mockRejectedValue(new Error('network down'));
    const { context, written } = buildContext({ [FILE]: EXISTING_YAML });

    await pullConsentSites.call(context, flags());

    expect(context.process.exitCode).toBe(1);
    expect(written.size).toBe(0);
    expect(context.stderr).toContain('Failed to pull consent sites');
    expect(context.stderr).toContain('network down');
  });

  it('exits non-zero and writes nothing when the pulled rows are invalid', async () => {
    pullTranscendConfigurationMock.mockResolvedValue({
      'consent-sites': [{ description: 'row without a host' }],
    });
    const { context, written } = buildContext({ [FILE]: EXISTING_YAML });

    await pullConsentSites.call(context, flags());

    expect(context.process.exitCode).toBe(1);
    expect(written.size).toBe(0);
    expect(context.stderr).toContain('Failed to merge pulled consent sites');
  });

  it('refuses to overwrite an invalid existing file', async () => {
    const { context, written } = buildContext({ [FILE]: 'consent-sites: not-a-list\n' });

    await pullConsentSites.call(context, flags());

    expect(context.process.exitCode).toBe(1);
    expect(written.size).toBe(0);
    expect(pullTranscendConfigurationMock).not.toHaveBeenCalled();
    expect(context.stderr).toContain('existing file is invalid');
  });

  it('fails when the target file does not exist', async () => {
    const { context, written } = buildContext({});

    await pullConsentSites.call(context, flags());

    expect(context.process.exitCode).toBe(1);
    expect(written.size).toBe(0);
    expect(pullTranscendConfigurationMock).not.toHaveBeenCalled();
    expect(context.stderr).toContain('does not exist on disk');
  });

  it('--dryRun prints a diff and writes nothing', async () => {
    const { context, written } = buildContext({ [FILE]: EXISTING_YAML });

    await pullConsentSites.call(context, flags({ dryRun: true }));

    expect(context.process.exitCode).toBeUndefined();
    expect(written.size).toBe(0);
    expect(context.stdout).toContain('new.example.com');
    expect(context.stdout).toContain('Nothing was written');
  });
});
