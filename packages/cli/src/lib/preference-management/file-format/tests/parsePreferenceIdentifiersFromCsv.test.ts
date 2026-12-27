import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PersistedState } from '@transcend-io/persisted-state';
import { FileFormatState } from '@transcend-io/preference-upload-core';
import { IdentifierType } from '@transcend-io/privacy-types';
import { type Identifier } from '@transcend-io/sdk';
import { describe, it, expect } from 'vitest';

import { parsePreferenceIdentifiersFromCsv } from '../parsePreferenceIdentifiersFromCsv.js';

const orgIdentifiers = [
  {
    id: 'id-email',
    name: 'email',
    isUniqueOnPreferenceStore: true,
    type: IdentifierType.Email,
    regex: '',
    selectOptions: [],
    privacyCenterVisibility: [],
    dataSubjects: [],
    isRequiredInForm: false,
    placeholder: '',
    displayTitle: { defaultMessage: 'Email' },
    displayDescription: { defaultMessage: '' },
    displayOrder: 0,
    sqlVariable: '',
    sqlLookupVariable: '',
  },
] satisfies Identifier[];

function createSchemaState(): PersistedState<typeof FileFormatState> {
  const dir = mkdtempSync(join(tmpdir(), 'file-format-identifiers-'));
  return new PersistedState(join(dir, 'schema.json'), FileFormatState, {
    columnToPurposeName: {},
    columnToIdentifier: {
      email: { name: 'email', isUniqueOnPreferenceStore: true },
    },
    lastFetchedAt: new Date().toISOString(),
  });
}

describe('parsePreferenceIdentifiersFromCsv', () => {
  it('throws in non-interactive mode when a row lacks a unique identifier value', async () => {
    const schemaState = createSchemaState();

    await expect(
      parsePreferenceIdentifiersFromCsv(
        [
          { email: '', Marketing: 'true' },
          { email: 'ok@example.com', Marketing: 'false' },
        ],
        {
          schemaState,
          orgIdentifiers,
          allowedIdentifierNames: ['email'],
          identifierColumns: ['email'],
          nonInteractive: true,
        },
      ),
    ).rejects.toThrow(/do not have any unique identifier values/);
  });

  it('returns preferences when every row has a unique identifier', async () => {
    const schemaState = createSchemaState();

    const { preferences } = await parsePreferenceIdentifiersFromCsv(
      [{ email: 'a@example.com' }, { email: 'b@example.com' }],
      {
        schemaState,
        orgIdentifiers,
        allowedIdentifierNames: ['email'],
        identifierColumns: ['email'],
        nonInteractive: true,
      },
    );

    expect(preferences).toHaveLength(2);
  });
});
