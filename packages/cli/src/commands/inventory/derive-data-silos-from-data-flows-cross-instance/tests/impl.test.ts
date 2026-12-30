import fs, { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildContextForTest } from '../../../../lib/tests/helpers/buildContextForTest.js';

vi.mock('@transcend-io/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@transcend-io/sdk')>()),
  buildTranscendGraphQLClient: vi.fn(() => ({})),
  fetchAndIndexCatalogs: vi.fn(async () => ({
    serviceToTitle: { adService: 'Ad Service', siteService: 'Site Service' },
    serviceToSupportedIntegration: { adService: true, siteService: false },
  })),
}));

const { parseTranscendYaml } = await import('@transcend-io/sdk');
const { deriveDataSilosFromDataFlowsCrossInstance } = await import('../impl.js');

describe('deriveDataSilosFromDataFlowsCrossInstance', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'derive-data-silos-'));
    writeFileSync(
      join(directory, 'instance-a.yml'),
      `data-flows:
  - value: ads.example.com
    type: HOST
    service: adService
    trackingPurposes: [SaleOfInfo]
  - value: site.example.com
    type: HOST
    service: siteService
    trackingPurposes: [Functional]
`,
    );
    writeFileSync(
      join(directory, 'instance-b.yml'),
      `data-flows:
  - value: ads.example.com
    type: HOST
    service: adService
    trackingPurposes: [SaleOfInfo]
`,
    );
  });

  it('combines the services of every instance and labels their tech type', async () => {
    const output = join(mkdtempSync(join(tmpdir(), 'derive-output-')), 'data-silos.yml');

    await deriveDataSilosFromDataFlowsCrossInstance.call(buildContextForTest({ fs }), {
      auth: 'key',
      dataFlowsYmlFolder: directory,
      output,
      transcendUrl: 'https://api.transcend.io',
    });

    const { 'data-silos': dataSilos = [] } = parseTranscendYaml(readFileSync(output, 'utf8'));
    const attribute = (index: number, key: string): string[] | undefined =>
      dataSilos[index]?.attributes?.find((attr) => attr.key === key)?.values;

    expect(dataSilos).toHaveLength(2);
    expect(dataSilos[0]).toMatchObject({ title: 'Ad Service', integrationName: 'adService' });
    expect(attribute(0, 'Tech Type')).toEqual(['Ad Tech']);
    expect(attribute(0, 'Business Units')).toEqual(['instance-a', 'instance-b']);
    expect(dataSilos[1]).toMatchObject({
      title: 'Site Service',
      integrationName: 'promptAPerson',
      'outer-type': 'siteService',
    });
    expect(attribute(1, 'Tech Type')).toEqual(['Site Tech']);
    expect(attribute(1, 'Business Units')).toEqual(['instance-a']);
  });
});
