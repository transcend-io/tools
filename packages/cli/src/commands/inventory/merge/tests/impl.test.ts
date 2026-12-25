import type fs from 'node:fs';

import { describe, expect, it } from 'vitest';

import { buildContextForTest } from '../../../../lib/tests/helpers/buildContextForTest.js';
import { merge, type InventoryMergeCommandFlags } from '../impl.js';

const SHARED_YAML = `consent-manager:
  reportOnly: false
  domains:
    - example.com
data-flows:
  - value: cdn.example.com
    type: HOST
    trackingPurposes:
      - Analytics
    status: LIVE
cookies:
  - name: _shared
    trackingPurposes:
      - Functional
`;

const SITE_GROUP_YAML = `consent-manager:
  domains:
    - labs.example.com
data-flows:
  - value: tags.vendor.example
    type: HOST
    trackingPurposes:
      - Marketing
cookies:
  - name: _shared
    description: Shared cookie, documented by the site group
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
  // The fake process inherits `exitCode` from the real process, which earlier tests in this
  // file set to 1. Start each case from a clean slate.
  context.process.exitCode = undefined;
  return { context, written };
}

const flags = (
  overrides: Partial<InventoryMergeCommandFlags> = {},
): InventoryMergeCommandFlags => ({
  files: ['./shared.yml', './labs.yml'],
  output: './transcend.yml',
  variables: '',
  dryRun: false,
  ...overrides,
});

describe('inventory merge', () => {
  it('writes one merged file with rows from every input and unioned domains', async () => {
    const { context, written } = buildContext({
      './shared.yml': SHARED_YAML,
      './labs.yml': SITE_GROUP_YAML,
    });

    await merge.call(context, flags());

    expect(context.process.exitCode).toBeUndefined();
    const contents = written.get('./transcend.yml');
    expect(contents).toContain('cdn.example.com');
    expect(contents).toContain('tags.vendor.example');
    expect(contents).toContain('labs.example.com');
    // The shared cookie appears once, with the description filled in from the site-group file
    expect(contents?.match(/_shared/g)).toHaveLength(1);
    expect(contents).toContain('Shared cookie, documented by the site group');
  });

  it('exits non-zero and writes nothing when tracking purposes conflict', async () => {
    const conflictingYaml = `data-flows:
  - value: cdn.example.com
    type: HOST
    trackingPurposes:
      - Marketing
`;
    const { context, written } = buildContext({
      './shared.yml': SHARED_YAML,
      './labs.yml': conflictingYaml,
    });

    await merge.call(context, flags());

    expect(context.process.exitCode).toBe(1);
    expect(written.size).toBe(0);
    expect(context.stderr).toContain('data-flows');
    expect(context.stderr).toContain('cdn.example.com::HOST');
    expect(context.stderr).toContain('trackingPurposes');
    expect(context.stderr).toContain('./shared.yml');
    expect(context.stderr).toContain('./labs.yml');
  });

  it('refuses to overwrite an input file', async () => {
    const { context, written } = buildContext({
      './shared.yml': SHARED_YAML,
      './labs.yml': SITE_GROUP_YAML,
    });

    await merge.call(context, flags({ output: './shared.yml' }));

    expect(context.process.exitCode).toBe(1);
    expect(written.size).toBe(0);
    expect(context.stderr).toContain('also an input file');
  });

  it('requires at least two files', async () => {
    const { context, written } = buildContext({ './shared.yml': SHARED_YAML });

    await merge.call(context, flags({ files: ['./shared.yml'] }));

    expect(context.process.exitCode).toBe(1);
    expect(written.size).toBe(0);
    expect(context.stderr).toContain('at least two files');
  });

  it('--dryRun prints a diff and writes nothing', async () => {
    const { context, written } = buildContext({
      './shared.yml': SHARED_YAML,
      './labs.yml': SITE_GROUP_YAML,
      './transcend.yml': 'vendors:\n  - title: Old\n',
    });

    await merge.call(context, flags({ dryRun: true }));

    expect(context.process.exitCode).toBeUndefined();
    expect(written.size).toBe(0);
    expect(context.stdout).toContain('+');
    expect(context.stdout).toContain('cdn.example.com');
    expect(context.stdout).toContain('Nothing was written');
  });
});
