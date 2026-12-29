import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ToolClients } from '@transcend-io/mcp-server-base';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  pull: vi.fn(),
  sync: vi.fn(),
}));

vi.mock('@transcend-io/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@transcend-io/sdk')>()),
  pullTranscendConfiguration: sdk.pull,
  syncConfigurationToTranscend: sdk.sync,
  previewPush: vi.fn(),
}));

vi.mock('@transcend-io/mcp-server-base', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@transcend-io/mcp-server-base')>()),
  createGraphqlRequestClient: () => ({ marker: 'client' }),
}));

const { getConfigTools } = await import('../src/index.js');

const clients = {
  rest: {} as never,
  graphql: { effectiveAuth: () => ({ type: 'apiKey', apiKey: 'k' }) } as never,
  dashboardUrl: 'https://app.transcend.io',
} satisfies ToolClients;

const tools = getConfigTools(clients);
const tool = (name: string) => tools.find((t) => t.name === name)!;

function tempDir(): string {
  return mkdtempSync(path.join(tmpdir(), 'mcp-config-'));
}

describe('tool definitions', () => {
  it('exposes the seven tools', () => {
    expect(tools.map((t) => t.name)).toEqual([
      'config_pull',
      'config_diff',
      'config_push',
      'config_preview_push',
      'config_get_schema',
      'admin_list_audit_events',
      'admin_get_audit_transaction',
    ]);
  });

  it('marks disk tools as local-filesystem only and gates push', () => {
    expect(tool('config_pull').requireLocalFilesystem).toBe(true);
    expect(tool('config_diff').requireLocalFilesystem).toBe(true);
    expect(tool('config_push').requireLocalFilesystem).toBe(true);
    expect(tool('config_get_schema').requireLocalFilesystem).toBeUndefined();
    expect(tool('config_diff').readOnly).toBe(true);
    expect(tool('config_diff').confirmation).toBeUndefined();
    expect(tool('config_push').confirmation?.hint).toBeTruthy();
    expect(tool('config_pull').confirmation).toBeUndefined();
  });
});

describe('config_pull', () => {
  beforeEach(() => {
    sdk.pull.mockReset();
    sdk.pull.mockResolvedValue({ 'data-silos': [{ title: 'Silo A', integrationName: 'server' }] });
  });

  it('writes yaml and returns counts without contents', async () => {
    const filePath = path.join(tempDir(), 'out', 'transcend.yml');

    const result = (await tool('config_pull').handler({
      filePath,
      resources: ['dataSilos'],
    })) as { sections: Record<string, number>; filePath: string };

    expect(result.sections).toEqual({ 'data-silos': 1 });
    expect(JSON.stringify(result)).not.toContain('Silo A');
    expect(readFileSync(filePath, 'utf-8')).toContain('Silo A');
    expect(sdk.pull.mock.calls[0]![1]).toMatchObject({
      resources: ['dataSilos'],
      pageSize: 50,
      dataSiloIds: [],
    });
  });

  it('expands "all" to every resource', async () => {
    const filePath = path.join(tempDir(), 'transcend.yml');
    await tool('config_pull').handler({ filePath, resources: ['all'] });
    expect(sdk.pull.mock.calls[0]![1].resources.length).toBeGreaterThan(25);
  });

  it('caps pull resources when TRANSCEND_CONFIG_RESOURCES is set', async () => {
    vi.stubEnv('TRANSCEND_CONFIG_RESOURCES', 'dataSilos,purposes');
    const filePath = path.join(tempDir(), 'transcend.yml');
    await tool('config_pull').handler({ filePath, resources: ['all'] });
    expect(sdk.pull.mock.calls[0]![1].resources).toEqual(['dataSilos', 'purposes']);
    vi.unstubAllEnvs();
  });

  it('rejects unknown section names and lists the valid ones', async () => {
    const filePath = path.join(tempDir(), 'transcend.yml');
    await expect(tool('config_pull').handler({ filePath, resources: ['nope'] })).rejects.toThrow(
      /Unknown sections: nope\. Valid sections: .*dataSilos/,
    );
    await expect(
      tool('config_pull').handler({ filePath, trackerStatuses: ['JUNK'] }),
    ).rejects.toThrow(/Valid: LIVE, NEEDS_REVIEW/);
    expect(sdk.pull).not.toHaveBeenCalled();
  });

  it('refuses to overwrite unless asked', async () => {
    const filePath = path.join(tempDir(), 'transcend.yml');
    writeFileSync(filePath, 'existing: true\n');

    await expect(tool('config_pull').handler({ filePath })).rejects.toThrow(/already exists/);
    expect(readFileSync(filePath, 'utf-8')).toBe('existing: true\n');
    expect(sdk.pull).not.toHaveBeenCalled();

    await tool('config_pull').handler({ filePath, overwrite: true });
    expect(readFileSync(filePath, 'utf-8')).toContain('Silo A');
  });

  describe('merge', () => {
    const existing = [
      'consent-manager:',
      '  webhookHeaders:',
      '    - name: x-transcend-token',
      '      value: <<parameters.consentDeploymentWebhookToken>>',
      '      isSecret: true',
      '  domains:',
      '    - example.com',
      'consent-sites:',
      '  - host: app.example.com',
      '    description: Mine',
      '    owners:',
      '      - owner@example.com',
      '  - host: retired.example.com',
      '',
    ].join('\n');

    beforeEach(() => {
      sdk.pull.mockResolvedValue({
        'consent-sites': [
          { host: 'app.example.com', description: 'Remote', owners: ['pulled@example.com'] },
          { host: 'new.example.com' },
        ],
      });
    });

    it('merges into an existing file without overwrite and reports unmatched rows', async () => {
      const filePath = path.join(tempDir(), 'transcend.yml');
      writeFileSync(filePath, existing);

      const result = (await tool('config_pull').handler({
        filePath,
        resources: ['consentSites'],
        merge: true,
      })) as {
        merged: { added: Record<string, number> };
        unmatchedRows: { section: string; identity: string }[];
      };

      const written = readFileSync(filePath, 'utf-8');
      expect(written).toContain('description: Mine');
      expect(written).not.toContain('Remote');
      expect(written).toContain('owner@example.com');
      expect(written).not.toContain('pulled@example.com');
      expect(written).toContain('host: new.example.com');
      expect(written).toContain('host: retired.example.com');
      // The parameter token survives verbatim, with no sentinel or offline value left.
      expect(written).toContain('value: <<parameters.consentDeploymentWebhookToken>>');
      expect(written).not.toContain('__transcend-preserved-parameter-');
      expect(written).not.toContain('offline-inventory-check');
      // Pulled consent-site hosts are unioned into consent-manager.domains.
      expect(written).toContain('- example.com');
      expect(written).toMatch(/- new\.example\.com$/m);
      expect(result.merged.added).toEqual({ 'consent-sites': 1 });
      expect(result.unmatchedRows).toEqual([
        { section: 'consent-sites', identity: 'retired.example.com' },
      ]);
    });

    it('never overwrites description, owners, teams, or attributes on a data flow row', async () => {
      const filePath = path.join(tempDir(), 'transcend.yml');
      writeFileSync(
        filePath,
        [
          'data-flows:',
          '  - value: cdn.example.com',
          '    type: HOST',
          '    description: Mine',
          '    owners:',
          '      - repo@example.com',
          '    teams:',
          '      - platform',
          '    attributes:',
          '      - key: tier',
          '        values:',
          '          - repo',
          '',
        ].join('\n'),
      );
      sdk.pull.mockResolvedValue({
        'data-flows': [
          {
            value: 'cdn.example.com',
            type: 'HOST',
            description: 'Remote',
            trackingPurposes: ['Analytics'],
            owners: ['pulled@example.com'],
            teams: ['other'],
            attributes: [{ key: 'tier', values: ['pulled'] }],
          },
        ],
      });

      const result = (await tool('config_pull').handler({
        filePath,
        resources: ['dataFlows'],
        merge: true,
      })) as { merged: { updated: Record<string, number> } };

      const written = readFileSync(filePath, 'utf-8');
      expect(written).toContain('description: Mine');
      expect(written).not.toContain('Remote');
      expect(written).toContain('repo@example.com');
      expect(written).not.toContain('pulled@example.com');
      expect(written).toContain('- platform');
      expect(written).not.toContain('- other');
      expect(written).toContain('- repo');
      expect(written).not.toContain('- pulled');
      // Pulled classification fields still land.
      expect(written).toContain('- Analytics');
      expect(result.merged.updated).toEqual({ 'data-flows': 1 });
    });

    it('writes a normal pull when the file does not exist', async () => {
      const filePath = path.join(tempDir(), 'transcend.yml');
      const result = await tool('config_pull').handler({
        filePath,
        resources: ['consentSites'],
        merge: true,
      });

      expect(readFileSync(filePath, 'utf-8')).toContain('host: app.example.com');
      expect(result).not.toHaveProperty('unmatchedRows');
      expect(result).not.toHaveProperty('merged');
    });

    it('does not report merge details on a plain overwrite', async () => {
      const filePath = path.join(tempDir(), 'transcend.yml');
      writeFileSync(filePath, existing);
      const result = await tool('config_pull').handler({ filePath, overwrite: true });

      expect(result).not.toHaveProperty('unmatchedRows');
      expect(result).not.toHaveProperty('merged');
      expect(readFileSync(filePath, 'utf-8')).not.toContain('retired.example.com');
    });

    it('refuses to merge into an invalid existing file and writes nothing', async () => {
      const filePath = path.join(tempDir(), 'transcend.yml');
      writeFileSync(filePath, 'data-flows: not-a-list\n');

      await expect(
        tool('config_pull').handler({ filePath, resources: ['dataFlows'], merge: true }),
      ).rejects.toThrow(/Cannot merge the pull into .* because the existing file is invalid/);
      expect(readFileSync(filePath, 'utf-8')).toBe('data-flows: not-a-list\n');
    });

    it('writes nothing when the merged result is invalid', async () => {
      const filePath = path.join(tempDir(), 'transcend.yml');
      writeFileSync(filePath, existing);
      sdk.pull.mockResolvedValue({
        'consent-sites': [{ description: 'row without a host' }],
      });

      await expect(
        tool('config_pull').handler({ filePath, resources: ['consentSites'], merge: true }),
      ).rejects.toThrow(/because the merged result is invalid/);
      expect(readFileSync(filePath, 'utf-8')).toBe(existing);
    });

    it('accepts the merge input in the schema', () => {
      expect(
        tool('config_pull').zodSchema.safeParse({ filePath: '/tmp/x.yml', merge: true }).success,
      ).toBe(true);
    });
  });

  it('rejects non-yaml and relative paths before any request', async () => {
    await expect(tool('config_pull').handler({ filePath: '/tmp/x.txt' })).rejects.toThrow();
    await expect(tool('config_pull').handler({ filePath: 'x.yml' })).rejects.toThrow();
    expect(sdk.pull).not.toHaveBeenCalled();
    expect(existsSync('/tmp/x.txt')).toBe(false);
  });
});

describe('config_push', () => {
  beforeEach(() => {
    sdk.sync.mockReset();
    sdk.sync.mockResolvedValue({ success: true, errors: [] });
  });

  it('syncs the parsed file and drops empty sections', async () => {
    const filePath = path.join(tempDir(), 'transcend.yml');
    writeFileSync(filePath, 'enrichers: []\nbusiness-entities:\n  - title: Acme\n');

    const result = (await tool('config_push').handler({
      filePath,
      publishToPrivacyCenter: true,
    })) as { success: boolean; sections: Record<string, number>; requiredScopes: string[] };

    expect(result.success).toBe(true);
    expect(result.sections).toEqual({ 'business-entities': 1 });
    expect(result.requiredScopes).toEqual(['manageDataInventory']);
    const [input, , options] = sdk.sync.mock.calls[0]!;
    expect(Object.keys(input)).toEqual(['business-entities']);
    expect(options).toMatchObject({ publishToPrivacyCenter: true, classifyService: false });
  });

  it('fills <<parameters.x>> variables', async () => {
    const filePath = path.join(tempDir(), 'transcend.yml');
    writeFileSync(filePath, 'business-entities:\n  - title: <<parameters.name>>\n');

    await tool('config_push').handler({ filePath, variables: { name: 'Acme' } });

    expect(sdk.sync.mock.calls[0]![0]['business-entities'][0].title).toBe('Acme');
  });

  it('reports a missing variable as a validation error', async () => {
    const filePath = path.join(tempDir(), 'transcend.yml');
    writeFileSync(filePath, 'business-entities:\n  - title: <<parameters.name>>\n');

    await expect(tool('config_push').handler({ filePath })).rejects.toThrow(/not a valid/);
    expect(sdk.sync).not.toHaveBeenCalled();
  });

  it('returns errors and logs when the sync fails', async () => {
    sdk.sync.mockResolvedValue({
      success: false,
      errors: [{ resource: 'business-entities', item: 'Acme', message: 'nope' }],
    });
    const filePath = path.join(tempDir(), 'transcend.yml');
    writeFileSync(filePath, 'business-entities:\n  - title: Acme\n');

    const result = (await tool('config_push').handler({ filePath })) as {
      success: boolean;
      errors: unknown[];
    };

    expect(result.success).toBe(false);
    expect(result.errors).toHaveLength(1);
  });

  it('reports a missing file', async () => {
    await expect(
      tool('config_push').handler({ filePath: path.join(tempDir(), 'missing.yml') }),
    ).rejects.toThrow(/Could not read/);
  });
});

describe('config_diff', () => {
  beforeEach(() => {
    sdk.pull.mockReset();
    sdk.pull.mockResolvedValue({
      vendors: [{ title: 'Segment', description: 'CDP' }],
    });
  });

  it('returns a fenced diff from the push plan', async () => {
    const filePath = path.join(tempDir(), 'transcend.yml');
    writeFileSync(
      filePath,
      'vendors:\n  - title: Segment\n    description: Customer data platform\n',
    );

    const envelope = (await tool('config_diff').handler({ filePath })) as {
      success: boolean;
      data: { diff: string; hasChanges: boolean; nextStep: string };
    };

    expect(envelope.success).toBe(true);
    expect(envelope.data.hasChanges).toBe(true);
    expect(envelope.data.diff.startsWith('```diff')).toBe(true);
    expect(envelope.data.diff).toContain('Customer data platform');
    expect(envelope.data.diff).toContain('CDP');
    expect(envelope.data.nextStep).toContain('config_push');
    expect(sdk.pull.mock.calls[0]![1]).toMatchObject({
      resources: ['vendors'],
      dataSiloIds: [],
      integrationNames: [],
    });
  });
});

describe('config_get_schema', () => {
  it('returns a section catalog without resources', async () => {
    const result = (await tool('config_get_schema').handler({})) as {
      success: boolean;
      data: {
        schema?: { properties: Record<string, unknown> };
        keyBySection: Record<string, string>;
        validSections: string[];
        hint: string;
      };
    };
    expect(result.success).toBe(true);
    expect(result.data.schema).toBeUndefined();
    expect(result.data.keyBySection.dataSilos).toBe('data-silos');
    expect(result.data.validSections).toContain('dataSilos');
    expect(result.data.hint).toContain('resources');
  });

  it('returns the full schema when includeFullSchema is true', async () => {
    const { data } = (await tool('config_get_schema').handler({
      includeFullSchema: true,
    })) as {
      success: boolean;
      data: {
        schema: { properties: Record<string, unknown> };
        keyBySection: Record<string, string>;
        warning: string;
      };
    };
    expect(Object.keys(data.schema.properties)).toContain('data-silos');
    expect(data.keyBySection.dataSilos).toBe('data-silos');
    expect(data.warning).toContain('160k tokens');
  });

  it('narrows to chosen sections', async () => {
    const { data } = (await tool('config_get_schema').handler({
      resources: ['dataSilos', 'purposes'],
    })) as {
      success: boolean;
      data: {
        schema: { properties: Record<string, unknown> };
        keyBySection: Record<string, string>;
      };
    };

    expect(Object.keys(data.schema.properties).sort()).toEqual(
      Object.values(data.keyBySection).sort(),
    );
    expect(Object.keys(data.schema.properties)).not.toContain('enrichers');
  });
});
