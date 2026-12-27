import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PersistedState } from '@transcend-io/persisted-state';
import {
  FileFormatState,
  type ColumnPurposeMap,
  type PreferenceTopic,
} from '@transcend-io/preference-upload-core';
import { PreferenceTopicType } from '@transcend-io/privacy-types';
import { describe, it, expect } from 'vitest';

import { parsePreferenceAndPurposeValuesFromCsv } from '../parsePreferenceAndPurposeValuesFromCsv.js';

const multiSelectTopic = {
  slug: 'Interests',
  type: PreferenceTopicType.MultiSelect,
  purpose: { trackingType: 'Marketing' },
  preferenceOptionValues: [{ slug: 'a' }, { slug: 'b' }, { slug: 'none' }],
} as PreferenceTopic;

function createSchemaState(
  columnToPurposeName: ColumnPurposeMap,
): PersistedState<typeof FileFormatState> {
  const dir = mkdtempSync(join(tmpdir(), 'file-format-purpose-values-'));
  return new PersistedState(join(dir, 'schema.json'), FileFormatState, {
    columnToPurposeName,
    columnToIdentifier: { email: { name: 'email', isUniqueOnPreferenceStore: true } },
    timestampColumn: 'updatedAt',
    lastFetchedAt: new Date().toISOString(),
  });
}

describe('parsePreferenceAndPurposeValuesFromCsv', () => {
  it('in non-interactive mode accepts multi-select cells when each token is mapped', async () => {
    const schemaState = createSchemaState({
      Interests: {
        purpose: 'Marketing',
        preference: 'Interests',
        valueMapping: { a: 'a', b: 'b' },
      },
    });

    await expect(
      parsePreferenceAndPurposeValuesFromCsv(
        [{ email: 'a@example.com', updatedAt: '2024-01-01', Interests: 'a,b' }],
        schemaState,
        {
          purposeSlugs: ['Marketing'],
          preferenceTopics: [multiSelectTopic],
          forceTriggerWorkflows: false,
          columnsToIgnore: [],
          nonInteractive: true,
        },
      ),
    ).resolves.toBeDefined();
  });

  it('does not auto-map option slug "none" to null for a select preference', async () => {
    const selectTopic = {
      slug: 'Channel',
      type: PreferenceTopicType.Select,
      purpose: { trackingType: 'Marketing' },
      preferenceOptionValues: [{ slug: 'none' }, { slug: 'email' }],
    } as PreferenceTopic;
    const schemaState = createSchemaState({
      Channel: {
        purpose: 'Marketing',
        preference: 'Channel',
        valueMapping: {},
      },
    });

    await expect(
      parsePreferenceAndPurposeValuesFromCsv(
        [{ email: 'a@example.com', updatedAt: '2024-01-01', Channel: 'none' }],
        schemaState,
        {
          purposeSlugs: ['Marketing'],
          preferenceTopics: [selectTopic],
          forceTriggerWorkflows: false,
          columnsToIgnore: [],
          nonInteractive: true,
        },
      ),
    ).rejects.toThrow(/has no mapping/);
  });
});
