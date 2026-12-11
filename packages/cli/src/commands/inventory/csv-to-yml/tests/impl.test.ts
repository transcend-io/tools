import type fs from 'node:fs';
import path from 'node:path';

import { parseTranscendYaml } from '@transcend-io/sdk';
import { describe, expect, it } from 'vitest';

import {
  buildContextForTest,
  TestProcessExitError,
} from '../../../../lib/tests/helpers/buildContextForTest.js';
import { csvToYml } from '../impl.js';

const INPUT = './templates';
const OUTPUT = './transcend.yml';

/**
 * Build a test context backed by fake template files
 *
 * @param files - Template contents keyed by file name
 * @returns Context and the files written
 */
function buildContext(files: Record<string, string>): {
  /** Test context */
  context: ReturnType<typeof buildContextForTest>;
  /** Files written by the command */
  written: Map<string, string>;
} {
  const byPath = new Map(
    Object.entries(files).map(([name, contents]) => [path.join(INPUT, name), contents]),
  );
  const written = new Map<string, string>();
  const context = buildContextForTest({
    fs: {
      existsSync: (filePath: string) => byPath.has(filePath),
      readFileSync: (filePath: string) => byPath.get(filePath),
      writeFileSync: (filePath: string, contents: string) => written.set(filePath, contents),
    } as unknown as typeof fs,
  });
  return { context, written };
}

describe('inventory csv-to-yml', () => {
  it('writes a transcend.yml that push can read', () => {
    const { context, written } = buildContext({
      'business-entities.csv': 'title,headquarterCountry\nAcme Inc.,US\n',
      'data-systems.csv': 'title,integrationName,disabled\nSalesforce,salesforce,true\n',
    });

    csvToYml.call(context, { input: INPUT, output: OUTPUT });

    expect(parseTranscendYaml(written.get(OUTPUT)!)).toEqual({
      'business-entities': [{ title: 'Acme Inc.', headquarterCountry: 'US' }],
      'data-silos': [{ title: 'Salesforce', integrationName: 'salesforce', disabled: true }],
    });
    expect(context.stdout).toContain('1 business-entities, 1 data-silos');
  });

  it('exits when the folder has no templates', () => {
    const { context, written } = buildContext({});

    expect(() => csvToYml.call(context, { input: INPUT, output: OUTPUT })).toThrow(
      TestProcessExitError,
    );
    expect(context.stderr).toContain('No CSV templates found');
    expect(written.size).toBe(0);
  });

  it('exits with the cell location when a cell is invalid', () => {
    const { context, written } = buildContext({
      'data-systems.csv': 'title,integrationName,disabled\nSalesforce,salesforce,maybe\n',
    });

    expect(() => csvToYml.call(context, { input: INPUT, output: OUTPUT })).toThrow(
      TestProcessExitError,
    );
    expect(context.stderr).toContain(
      "data-systems.csv row 2, column disabled: 'maybe' must be true or false",
    );
    expect(written.size).toBe(0);
  });

  it('exits when every template has only a header row', () => {
    const { context, written } = buildContext({ 'vendors.csv': 'title,description\n' });

    expect(() => csvToYml.call(context, { input: INPUT, output: OUTPUT })).toThrow(
      TestProcessExitError,
    );
    expect(context.stderr).toContain('have no data rows');
    expect(written.size).toBe(0);
  });
});
