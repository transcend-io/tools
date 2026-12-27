import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PersistedState } from '@transcend-io/persisted-state';
import { FileFormatState } from '@transcend-io/preference-upload-core';
import { describe, it, expect } from 'vitest';

import { parsePreferenceFileFormatFromCsv } from '../parsePreferenceFileFormatFromCsv.js';

function createSchemaState({
  includeTimestamp = true,
  columnToIdentifier = {},
}: {
  includeTimestamp?: boolean;
  columnToIdentifier?: Record<string, { name: string; isUniqueOnPreferenceStore: boolean }>;
} = {}): PersistedState<typeof FileFormatState> {
  const dir = mkdtempSync(join(tmpdir(), 'file-format-schema-'));
  return new PersistedState(join(dir, 'schema.json'), FileFormatState, {
    columnToPurposeName: {},
    columnToIdentifier,
    lastFetchedAt: new Date().toISOString(),
    ...(includeTimestamp ? { timestampColumn: 'updatedAt' } : {}),
  });
}

describe('parsePreferenceFileFormatFromCsv', () => {
  it('throws in non-interactive mode when timestamp column is unset', async () => {
    const schemaState = createSchemaState({ includeTimestamp: false });

    await expect(
      parsePreferenceFileFormatFromCsv(
        [{ email: 'a@example.com', updatedAt: '2024-01-01T00:00:00.000Z' }],
        schemaState,
        { nonInteractive: true },
      ),
    ).rejects.toThrow(/No timestamp column configured/);
  });

  it('rejects rows whose timestamp does not parse', async () => {
    const schemaState = createSchemaState({
      columnToIdentifier: { email: { name: 'email', isUniqueOnPreferenceStore: true } },
    });

    await expect(
      parsePreferenceFileFormatFromCsv(
        [{ email: 'a@example.com', updatedAt: 'not-a-date' }],
        schemaState,
        { nonInteractive: true },
      ),
    ).rejects.toThrow(/missing or invalid.*0/);
  });

  it('rejects non-ISO timestamps that Date.parse would accept', async () => {
    const schemaState = createSchemaState({
      columnToIdentifier: { email: { name: 'email', isUniqueOnPreferenceStore: true } },
    });

    await expect(
      parsePreferenceFileFormatFromCsv(
        [{ email: 'a@example.com', updatedAt: '01/15/2026' }],
        schemaState,
        { nonInteractive: true },
      ),
    ).rejects.toThrow(/missing or invalid.*0/);
  });

  it('validates every row has a timestamp when configured', async () => {
    const schemaState = createSchemaState({
      columnToIdentifier: { email: { name: 'email', isUniqueOnPreferenceStore: true } },
    });

    await expect(
      parsePreferenceFileFormatFromCsv(
        [
          { email: 'a@example.com', updatedAt: '2024-01-01T00:00:00.000Z' },
          { email: 'b@example.com', updatedAt: '' },
        ],
        schemaState,
        { nonInteractive: true },
      ),
    ).rejects.toThrow(/missing or invalid.*1/);
  });

  it('returns schema state when all timestamps are present', async () => {
    const schemaState = createSchemaState({
      columnToIdentifier: { email: { name: 'email', isUniqueOnPreferenceStore: true } },
    });

    const result = await parsePreferenceFileFormatFromCsv(
      [{ email: 'a@example.com', updatedAt: '2024-01-01T00:00:00.000Z' }],
      schemaState,
      { nonInteractive: true },
    );

    expect(result.getValue('timestampColumn')).toBe('updatedAt');
  });
});
