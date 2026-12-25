import { describe, it, expect } from 'vitest';

import type { PreferenceImportConfig } from '../preferenceImportConfig.js';
import {
  PreferenceImportValidationIssueCode,
  validatePreferenceCsvRowsAgainstConfig,
  type PreferenceTopicLike,
} from '../validatePreferenceCsvRows.js';

const baseConfig: PreferenceImportConfig = {
  partition: 'us',
  columnToIdentifier: {
    email_col: { name: 'email', isUniqueOnPreferenceStore: true },
  },
  columnToPurposeName: {
    marketing_col: {
      purpose: 'Marketing',
      preference: null,
      valueMapping: { true: true, false: false },
    },
    channel_col: {
      purpose: 'Marketing',
      preference: 'preferred_channel',
      valueMapping: { 'Email us': 'email' },
    },
    interests_col: {
      purpose: 'Marketing',
      preference: 'interests',
      valueMapping: { sports: 'sports' },
    },
  },
  skipWorkflowTriggers: true,
  timestampColumn: 'ts_col',
};

const topics: PreferenceTopicLike[] = [
  {
    slug: 'preferred_channel',
    type: 'SELECT',
    preferenceOptionValues: [{ slug: 'email' }, { slug: 'sms' }],
  },
  {
    slug: 'interests',
    type: 'MULTI_SELECT',
    preferenceOptionValues: [{ slug: 'sports' }, { slug: 'music' }],
  },
];

function validRow(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    email_col: 'person@example.com',
    marketing_col: 'true',
    channel_col: 'sms',
    interests_col: 'sports, music',
    ts_col: '2026-01-15T10:00:00Z',
    ...overrides,
  };
}

describe('validatePreferenceCsvRowsAgainstConfig', () => {
  it('keeps stable serialized values for every issue code', () => {
    expect(Object.values(PreferenceImportValidationIssueCode)).toEqual([
      'unmapped-column',
      'missing-column',
      'unmapped-value',
      'unmapped-token',
      'missing-identifier',
      'invalid-timestamp',
    ]);
  });

  it('passes fully valid rows with zero issues', () => {
    const result = validatePreferenceCsvRowsAgainstConfig([validRow()], baseConfig, {
      preferenceTopics: topics,
    });

    expect(result.issues).toEqual([]);
    expect(result.summary).toEqual({
      rowCount: 1,
      issueCount: 0,
      byCode: {},
      unmappedValues: [],
      columnsWithIssues: [],
    });
  });

  it('passes mapped select values and option slugs without a mapping entry', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [validRow({ channel_col: 'Email us' }), validRow({ channel_col: 'email' })],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.summary.issueCount).toBe(0);
  });

  it('passes null-like purpose values with no mapping entry', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [
        validRow({ marketing_col: '', channel_col: 'None' }),
        validRow({ marketing_col: 'N/A', interests_col: 'null' }),
        validRow({ marketing_col: 'undefined' }),
      ],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.summary.issueCount).toBe(0);
  });

  it('flags a purpose value with no mapping and lists it in the summary', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [validRow({ marketing_col: 'maybe' })],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]!).toMatchObject({
      rowNumber: 1,
      column: 'marketing_col',
      code: PreferenceImportValidationIssueCode.UnmappedValue,
      value: 'maybe',
    });
    expect(result.summary.byCode).toEqual({
      [PreferenceImportValidationIssueCode.UnmappedValue]: 1,
    });
    expect(result.summary.unmappedValues).toEqual([{ column: 'marketing_col', value: 'maybe' }]);
    expect(result.summary.columnsWithIssues).toEqual(['marketing_col']);
  });

  it('flags a select value that is neither mapped nor an option slug', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [validRow({ channel_col: 'pigeon' })],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.issues[0]!).toMatchObject({
      code: PreferenceImportValidationIssueCode.UnmappedValue,
      column: 'channel_col',
      value: 'pigeon',
    });
  });

  it('flags each unmapped multi-select token and accepts slug and mapped tokens', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [validRow({ interests_col: 'sports, cooking, music' })],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]!).toMatchObject({
      rowNumber: 1,
      column: 'interests_col',
      code: PreferenceImportValidationIssueCode.UnmappedToken,
      value: 'sports, cooking, music',
    });
    expect(result.summary.unmappedValues).toEqual([{ column: 'interests_col', value: 'cooking' }]);
  });

  it('flags a header no config entry explains, unless the column is ignored', () => {
    const rows = [validRow({ mystery_col: 'x' })];

    const flagged = validatePreferenceCsvRowsAgainstConfig(rows, baseConfig, {
      preferenceTopics: topics,
    });
    expect(flagged.issues).toEqual([
      expect.objectContaining({
        rowNumber: 0,
        column: 'mystery_col',
        code: PreferenceImportValidationIssueCode.UnmappedColumn,
      }),
    ]);

    const ignored = validatePreferenceCsvRowsAgainstConfig(
      rows,
      { ...baseConfig, columnsToIgnore: ['mystery_col'] },
      { preferenceTopics: topics },
    );
    expect(ignored.summary.issueCount).toBe(0);
  });

  it('flags a mapped purpose column missing from the header at row zero', () => {
    const config: PreferenceImportConfig = {
      ...baseConfig,
      columnToPurposeName: {
        ...baseConfig.columnToPurposeName,
        absent_col: { purpose: 'Marketing', preference: null, valueMapping: {} },
      },
    };

    const result = validatePreferenceCsvRowsAgainstConfig([validRow()], config, {
      preferenceTopics: topics,
    });

    expect(result.issues).toEqual([
      expect.objectContaining({
        rowNumber: 0,
        column: 'absent_col',
        code: PreferenceImportValidationIssueCode.MissingColumn,
      }),
    ]);
  });

  it('flags a missing identifier column once at header level with no value', () => {
    const row = validRow();
    delete row.email_col;

    const result = validatePreferenceCsvRowsAgainstConfig([row], baseConfig, {
      preferenceTopics: topics,
    });

    expect(result.issues).toEqual([
      expect.objectContaining({
        rowNumber: 0,
        column: 'email_col',
        code: PreferenceImportValidationIssueCode.MissingIdentifier,
      }),
    ]);
    expect('value' in result.issues[0]!).toBe(false);
  });

  it('flags empty identifier cells per row with the row number and no value', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [validRow(), validRow({ email_col: '  ' })],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.issues).toEqual([
      expect.objectContaining({
        rowNumber: 2,
        column: 'email_col',
        code: PreferenceImportValidationIssueCode.MissingIdentifier,
      }),
    ]);
    expect('value' in result.issues[0]!).toBe(false);
  });

  it('flags non-ISO timestamps and passes empty and valid timestamps', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [validRow({ ts_col: 'yesterday' }), validRow({ ts_col: '' }), validRow()],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.issues).toEqual([
      expect.objectContaining({
        rowNumber: 1,
        column: 'ts_col',
        code: PreferenceImportValidationIssueCode.InvalidTimestamp,
        value: 'yesterday',
      }),
    ]);
  });

  it('never exposes identifier cell text in issues or the summary', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [
        validRow({ email_col: 'secret@example.com', marketing_col: 'maybe' }),
        validRow({ email_col: '' }),
      ],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.summary.issueCount).toBe(2);
    expect(JSON.stringify(result)).not.toContain('secret@example.com');
    expect(JSON.stringify(result)).not.toContain('secret');
  });

  it('caps stored issues but keeps exact total and per-code counts', () => {
    const rows = Array.from({ length: 5 }, () => validRow({ marketing_col: 'maybe' }));

    const result = validatePreferenceCsvRowsAgainstConfig(rows, baseConfig, {
      preferenceTopics: topics,
      maxIssues: 2,
    });

    expect(result.issues).toHaveLength(2);
    expect(result.summary.rowCount).toBe(5);
    expect(result.summary.issueCount).toBe(5);
    expect(result.summary.byCode).toEqual({
      [PreferenceImportValidationIssueCode.UnmappedValue]: 5,
    });
    expect(result.summary.unmappedValues).toEqual([{ column: 'marketing_col', value: 'maybe' }]);
  });

  it('sorts distinct unmapped values by column then value', () => {
    const result = validatePreferenceCsvRowsAgainstConfig(
      [validRow({ marketing_col: 'perhaps', channel_col: 'pigeon' })],
      baseConfig,
      { preferenceTopics: topics },
    );

    expect(result.summary.unmappedValues).toEqual([
      { column: 'channel_col', value: 'pigeon' },
      { column: 'marketing_col', value: 'perhaps' },
    ]);
  });
});
