import { PreferenceTopicType } from '@transcend-io/privacy-types';
import { describe, expect, it } from 'vitest';

import { mapPreferenceRowToUpdate } from '../mapPreferenceRowToUpdate.js';
import type { PreferenceImportConfig } from '../preferenceImportConfig.js';
import type { PreferenceTopicLike } from '../resolvePreferenceCell.js';
import {
  validatePreferenceCsvRowsAgainstConfig,
  validatePreferenceImportRows,
} from '../validatePreferenceCsvRows.js';

const config: PreferenceImportConfig = {
  partition: 'preference-store',
  columnToIdentifier: {
    email: { name: 'email', isUniqueOnPreferenceStore: true },
  },
  columnToPurposeName: {
    marketing_opt_in: {
      purpose: 'Marketing',
      preference: null,
      valueMapping: { true: true, false: false },
    },
  },
  skipWorkflowTriggers: true,
};

describe('validatePreferenceImportRows', () => {
  it('passes rows whose values all have mappings', () => {
    const { issues, summary } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', marketing_opt_in: 'true' }],
      headers: ['email', 'marketing_opt_in'],
      config,
    });
    expect(issues).toEqual([]);
    expect(summary).toEqual({
      rowCount: 1,
      issueCount: 0,
      byCode: {},
      unmappedValues: [],
      columnsWithIssues: [],
      hasUnmappedValues: false,
    });
  });

  it('reports an unmapped purpose value in the summary', () => {
    const { issues, summary } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', marketing_opt_in: 'maybe' }],
      headers: ['email', 'marketing_opt_in'],
      config,
      firstRowNumber: 5001,
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      rowNumber: 5001,
      column: 'marketing_opt_in',
      code: 'unmapped-value',
      value: 'maybe',
    });
    expect(summary.hasUnmappedValues).toBe(true);
    expect(summary.unmappedValues).toEqual([{ column: 'marketing_opt_in', value: 'maybe' }]);
    expect(summary.byCode).toEqual({ 'unmapped-value': 1 });
  });

  it('never puts identifier cell text in issues or the summary', () => {
    // Why: timestamp and birth date issues normally carry the raw cell
    //   value, so identifier columns must suppress it in both branches.
    // Given: the email column configured as both timestamp and birth
    //   date column, holding a real email address.
    // When: the row is validated.
    // Then: both invalid issues are recorded with no email text anywhere.
    const { issues, summary } = validatePreferenceImportRows({
      rows: [{ email: 'person@example.com', marketing_opt_in: 'true' }],
      headers: ['email', 'marketing_opt_in'],
      config: {
        ...config,
        timestampColumn: 'email',
        birthDateColumn: 'email',
      },
    });
    expect(issues.map(({ code }) => code)).toEqual(['invalid-timestamp', 'invalid-birth-date']);
    expect(issues[0]!.value).toBeUndefined();
    expect(issues[1]!.value).toBeUndefined();
    expect(JSON.stringify({ issues, summary })).not.toContain('@example.com');
  });

  it('keeps every invalid row number past the stored issues cap', () => {
    // Why: process-part skips rows by row number, so rows past the cap
    //   must still be named even though their issues are not stored.
    // Given: three rows missing an identifier, with room for one stored issue.
    // When: the rows are validated with a one-issue storage cap.
    // Then: one issue is stored, but all three data rows (file rows 2-4) are invalid.
    const { issues, invalidRowNumbers } = validatePreferenceImportRows({
      rows: [
        { email: '', marketing_opt_in: 'true' },
        { email: '', marketing_opt_in: 'true' },
        { email: '', marketing_opt_in: 'false' },
      ],
      headers: ['email', 'marketing_opt_in'],
      config,
      maxIssues: 1,
    });
    expect(issues).toHaveLength(1);
    expect(invalidRowNumbers).toEqual([2, 3, 4]);
  });

  it('excludes header-level missing columns from invalid row numbers', () => {
    // Why: a missing mapped column fails the whole part at process time,
    //   so it must not mark individual rows invalid here.
    // Given: a file missing the purpose and timestamp columns.
    // When: the row is validated.
    // Then: no row number is invalid, the missing-column flag is set, and
    //   both missing columns are issues.
    const { issues, invalidRowNumbers, hasMissingMappedColumn } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com' }],
      headers: ['email'],
      config: { ...config, timestampColumn: 'consented_at' },
    });
    expect(invalidRowNumbers).toEqual([]);
    expect(hasMissingMappedColumn).toBe(true);
    expect(issues.map(({ code, column }) => `${code}:${column}`)).toEqual(
      expect.arrayContaining(['missing-column:marketing_opt_in', 'missing-column:consented_at']),
    );
  });

  it('keeps a data-row issue at row 1 when firstRowNumber is 1', () => {
    // Why: the process request places no lower bound on firstRowNumber, so
    //   a data row numbered 1 must stay invalid without failing the part.
    // Given: a first data row (numbered 1) with an empty identifier.
    // When: the row is validated with firstRowNumber 1.
    // Then: row 1 is invalid and the missing-column flag stays clear.
    const { invalidRowNumbers, hasMissingMappedColumn } = validatePreferenceImportRows({
      rows: [{ email: '', marketing_opt_in: 'true' }],
      headers: ['email', 'marketing_opt_in'],
      config,
      firstRowNumber: 1,
    });
    expect(invalidRowNumbers).toEqual([1]);
    expect(hasMissingMappedColumn).toBe(false);
  });

  it('flags a missing mapped column when firstRowNumber is 1', () => {
    // Why: header detection must not depend on the first data row number.
    // Given: a file missing the purpose column, first data row numbered 1.
    // When: the row is validated with firstRowNumber 1.
    // Then: the missing-column flag is set and no row number is invalid.
    const { invalidRowNumbers, hasMissingMappedColumn } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com' }],
      headers: ['email'],
      config,
      firstRowNumber: 1,
    });
    expect(invalidRowNumbers).toEqual([]);
    expect(hasMissingMappedColumn).toBe(true);
  });

  it('flags header drift and missing mapped columns', () => {
    const { issues, summary } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', surprise: 'x' }],
      headers: ['email', 'surprise'],
      config: {
        ...config,
        timestampColumn: 'consented_at',
      },
    });
    const codes = issues.map(({ code, column }) => `${code}:${column}`);
    expect(codes).toEqual(
      expect.arrayContaining([
        'missing-column:marketing_opt_in',
        'missing-column:consented_at',
        'unmapped-column:surprise',
      ]),
    );
    expect(summary.columnsWithIssues).toEqual(['marketing_opt_in', 'consented_at', 'surprise']);
  });

  it('accepts comma-separated tokens that all map through the config without topics', () => {
    // Why: processing never loads preference topics, so multi-select cells
    //   must pass on config token mappings alone or they never import.
    // Given: a preference column whose tokens all map to strings.
    // When: a row carries a comma-separated cell.
    // Then: no issue is recorded for the cell.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          channels: 'sms,email',
          marketing_opt_in: 'true',
        },
      ],
      headers: ['email', 'channels', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
    });
    expect(issues).toEqual([]);
  });

  it('flags a comma-separated cell with an unmapped token without topics', () => {
    // Why: a token with no config mapping must hold the row before any write.
    // Given: a preference column where one token has no mapping.
    // When: a row carries that token in a comma-separated cell.
    // Then: the cell is an unmapped-value issue naming the whole cell.
    const { issues, summary } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', channels: 'sms,chat' }],
      headers: ['email', 'channels'],
      config: {
        ...config,
        columnToPurposeName: {
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'channels',
      code: 'unmapped-value',
      value: 'sms,chat',
    });
    expect(summary.unmappedValues).toEqual([{ column: 'channels', value: 'sms,chat' }]);
  });

  it('flags invalid timestamps and accepts null-like values', () => {
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'N/A',
          consented_at: 'soon',
        },
        {
          email: 'b@example.com',
          marketing_opt_in: 'null',
          consented_at: '2025-01-01',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'consented_at'],
      config: { ...config, timestampColumn: 'consented_at' },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      rowNumber: 2,
      column: 'consented_at',
      code: 'invalid-timestamp',
    });
  });

  it('accepts null-like timestamps without an invalid-timestamp issue', () => {
    // Why: mapping treats null-like timestamp cells as missing and falls
    //   back to the import creation time, so validation must accept them.
    // Given: timestamp cells holding null-like text.
    // When: the rows are validated.
    // Then: no issue is recorded for any of those rows.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'true',
          consented_at: 'null',
        },
        {
          email: 'b@example.com',
          marketing_opt_in: 'true',
          consented_at: 'n/a',
        },
        {
          email: 'c@example.com',
          marketing_opt_in: 'true',
          consented_at: 'undefined',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'consented_at'],
      config: { ...config, timestampColumn: 'consented_at' },
    });
    expect(issues).toEqual([]);
  });

  it('accepts a datetime with no timezone offset', () => {
    // Why: mapping reads a timeless datetime as UTC, so validation must
    //   accept the same cells mapping accepts.
    // Given: timestamp cells with a time but no offset, T or space form.
    // When: the rows are validated.
    // Then: no issue is recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'true',
          consented_at: '2025-06-01T12:00:00',
        },
        {
          email: 'b@example.com',
          marketing_opt_in: 'true',
          consented_at: '2025-06-01 12:00:00',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'consented_at'],
      config: { ...config, timestampColumn: 'consented_at' },
    });
    expect(issues).toEqual([]);
  });

  it('accepts comma cells that collapse to one mapped token or none', () => {
    // Why: mapping drops empty and null-like tokens, so a trailing comma,
    //   a comma-only cell, and a cell with one surviving token all map.
    // Given: config-only preference cells of those shapes.
    // When: the rows are validated.
    // Then: no issue is recorded and no value is listed as unmapped.
    const { issues, summary } = validatePreferenceImportRows({
      rows: [
        { email: 'a@example.com', channels: 'sms,', marketing_opt_in: 'true' },
        { email: 'b@example.com', channels: ',', marketing_opt_in: 'true' },
        {
          email: 'c@example.com',
          channels: 'sms,null',
          marketing_opt_in: 'true',
        },
        {
          email: 'd@example.com',
          channels: 'null,null',
          marketing_opt_in: 'true',
        },
      ],
      headers: ['email', 'channels', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
    });
    expect(issues).toEqual([]);
    expect(summary.unmappedValues).toEqual([]);
    expect(summary.hasUnmappedValues).toBe(false);
  });

  it('flags a comma cell on a purpose column that mapping would reject', () => {
    // Why: a purpose cell must map as a whole to a boolean, so token
    //   splitting must not let a purpose cell pass that mapping rejects.
    // Given: a purpose cell holding two null-like tokens.
    // When: the row is validated.
    // Then: the cell is an unmapped-value issue.
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', marketing_opt_in: 'null,null' }],
      headers: ['email', 'marketing_opt_in'],
      config,
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'marketing_opt_in',
      code: 'unmapped-value',
      value: 'null,null',
    });
  });

  it('caps stored unmapped values at the issue maximum while counts stay exact', () => {
    // Why: a part with many distinct bad values must not build an
    //   unbounded summary or response payload.
    // Given: more distinct unmapped values than the storage maximum.
    // When: the rows are validated with a small maximum.
    // Then: stored issues and unmapped values stop at the maximum, the
    //   counts stay exact, and the unmapped flag stays set.
    const rows = [
      { email: 'a@example.com', marketing_opt_in: 'bad-1' },
      { email: 'b@example.com', marketing_opt_in: 'bad-2' },
      { email: 'c@example.com', marketing_opt_in: 'bad-3' },
      { email: 'd@example.com', marketing_opt_in: 'bad-4' },
    ];
    const { issues, summary } = validatePreferenceImportRows({
      rows,
      headers: ['email', 'marketing_opt_in'],
      config,
      maxIssues: 2,
    });
    expect(issues).toHaveLength(2);
    expect(summary.issueCount).toBe(rows.length);
    expect(summary.byCode).toEqual({
      'unmapped-value': rows.length,
    });
    expect(summary.unmappedValues).toEqual([
      { column: 'marketing_opt_in', value: 'bad-1' },
      { column: 'marketing_opt_in', value: 'bad-2' },
    ]);
    expect(summary.hasUnmappedValues).toBe(true);
  });

  it('flags preference values whose purpose has no enabled value', () => {
    // Why: mapping throws when a purpose has preferences but no enabled
    //   value, so validation must flag the row instead of accepting it.
    // Given: a purpose cell mapped to null and a mapped preference cell
    //   for the same purpose.
    // When: the row is validated.
    // Then: one missing-purpose-enabled issue names the purpose column.
    const { issues, summary } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: '',
          news_frequency: 'weekly',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'news_frequency'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, '': null },
          },
          news_frequency: {
            purpose: 'Marketing',
            preference: 'NewsFrequency',
            valueMapping: { weekly: 'WEEKLY' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      rowNumber: 2,
      column: 'marketing_opt_in',
      code: 'missing-purpose-enabled',
    });
    expect(summary.byCode).toEqual({
      'missing-purpose-enabled': 1,
    });
  });

  it('flags preferences for a purpose with no purpose column in the config', () => {
    // Why: a preference-only purpose can never gain an enabled value, so
    //   every mapped preference row would fail at write time.
    // Given: a config with only a preference column for the purpose.
    // When: a mapped preference row is validated.
    // Then: one missing-purpose-enabled issue with no column is recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', channels: 'email' }],
      headers: ['email', 'channels'],
      config: {
        ...config,
        columnToPurposeName: {
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]!.code).toBe('missing-purpose-enabled');
    expect(issues[0]!.column).toBeUndefined();
    expect(issues[0]).toMatchObject({ rowNumber: 2 });
  });

  it('does not add a missing-enabled issue when the purpose cell is already unmapped', () => {
    // Why: the unmapped purpose cell already blocks the row with the
    //   precise cell issue, so a second issue would double-count it.
    // Given: an unmapped purpose cell and a mapped preference cell.
    // When: the row is validated.
    // Then: only the unmapped-value issue is recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'maybe',
          news_frequency: 'weekly',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'news_frequency'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, '': null },
          },
          news_frequency: {
            purpose: 'Marketing',
            preference: 'NewsFrequency',
            valueMapping: { weekly: 'WEEKLY' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'marketing_opt_in',
      code: 'unmapped-value',
      value: 'maybe',
    });
  });

  it('flags invalid birth dates and accepts valid and null-like ones', () => {
    // Why: mapping throws on a birth date outside its accepted formats,
    //   so validation must flag the same cells instead of accepting them.
    // Given: valid, null-like, and invalid birth date cells.
    // When: the rows are validated.
    // Then: only the invalid cells are flagged.
    const rows = [
      {
        email: 'a@example.com',
        marketing_opt_in: 'true',
        dob: '1990-05-01',
      },
      { email: 'b@example.com', marketing_opt_in: 'true', dob: '1990-05' },
      { email: 'c@example.com', marketing_opt_in: 'true', dob: '05-1990' },
      { email: 'd@example.com', marketing_opt_in: 'true', dob: 'null' },
      {
        email: 'e@example.com',
        marketing_opt_in: 'true',
        dob: '1990-13-01',
      },
      {
        email: 'f@example.com',
        marketing_opt_in: 'true',
        dob: '1990-02-32',
      },
      {
        email: 'g@example.com',
        marketing_opt_in: 'true',
        dob: '1990-02-31',
      },
    ];
    const { issues, summary } = validatePreferenceImportRows({
      rows,
      headers: ['email', 'marketing_opt_in', 'dob'],
      config: { ...config, birthDateColumn: 'dob' },
    });
    const firstInvalidFileRowNumber = rows.length - 1;
    expect(issues.map(({ rowNumber }) => rowNumber)).toEqual([
      firstInvalidFileRowNumber,
      firstInvalidFileRowNumber + 1,
      rows.length + 1,
    ]);
    expect(issues[0]).toMatchObject({
      column: 'dob',
      code: 'invalid-birth-date',
    });
    expect(issues[0]!.value).toBeUndefined();
    expect(summary.byCode).toEqual({ 'invalid-birth-date': 3 });
  });

  it('accepts purpose and preference cells with surrounding whitespace', () => {
    // Why: comma tokens are trimmed before lookup, so whole cells with
    //   surrounding whitespace must resolve through the same mappings.
    // Given: purpose and preference cells padded with spaces.
    // When: the row is validated.
    // Then: no issue is recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: ' true ',
          news_frequency: ' weekly ',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'news_frequency'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          news_frequency: {
            purpose: 'Marketing',
            preference: 'NewsFrequency',
            valueMapping: { weekly: 'WEEKLY' },
          },
        },
      },
    });
    expect(issues).toEqual([]);
  });

  it('flags null-like identifier cells as missing identifiers', () => {
    // Why: an identifier cell holding null-like text carries no usable
    //   identifier, so it must block like a blank identifier cell.
    // Given: identifier cells holding null-like text and one real value.
    // When: the rows are validated.
    // Then: only the null-like rows are flagged, with no cell text.
    const { issues, summary } = validatePreferenceImportRows({
      rows: [
        { email: 'null', marketing_opt_in: 'true' },
        { email: ' n/a ', marketing_opt_in: 'true' },
        { email: 'a@example.com', marketing_opt_in: 'true' },
      ],
      headers: ['email', 'marketing_opt_in'],
      config,
    });
    expect(issues.map(({ code }) => code)).toEqual(['missing-identifier', 'missing-identifier']);
    expect(summary.byCode).toEqual({ 'missing-identifier': 2 });
    expect(JSON.stringify(issues)).not.toContain('n/a');
  });

  it('flags a preference cell that names an inherited Object property', () => {
    // Why: a cell holding "constructor" must not resolve through the
    //   Object prototype to a phantom mapping.
    // Given: a preference cell containing an inherited property name.
    // When: the row is validated.
    // Then: the cell is an unmapped-value issue.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          channels: 'constructor',
          marketing_opt_in: 'true',
        },
      ],
      headers: ['email', 'channels', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'channels',
      code: 'unmapped-value',
      value: 'constructor',
    });
  });

  it('flags calendar timestamps that do not exist', () => {
    // Why: a rolled-over date stores a different consent time than the
    //   customer wrote, so nonexistent calendar dates must not pass.
    // Given: a leap-day valid cell and two nonexistent calendar dates.
    // When: the rows are validated.
    // Then: only the nonexistent dates are flagged.
    const rows = [
      {
        email: 'a@example.com',
        marketing_opt_in: 'true',
        consented_at: '2025-02-30',
      },
      {
        email: 'b@example.com',
        marketing_opt_in: 'true',
        consented_at: '2024-02-29',
      },
      {
        email: 'c@example.com',
        marketing_opt_in: 'true',
        consented_at: '2025-02-29',
      },
    ];
    const { issues, summary } = validatePreferenceImportRows({
      rows,
      headers: ['email', 'marketing_opt_in', 'consented_at'],
      config: { ...config, timestampColumn: 'consented_at' },
    });
    const expectedRowNumbers = rows.flatMap((row, index) =>
      row.consented_at === '2024-02-29' ? [] : [index + 2],
    );
    expect(issues.map(({ rowNumber }) => rowNumber)).toEqual(expectedRowNumbers);
    expect(summary.byCode).toEqual({ 'invalid-timestamp': 2 });
  });

  it('truncates long cell text in issues and stored unmapped values', () => {
    // Why: issue messages land in a 255-character column, so one long
    //   cell must not overflow the message or bloat the summary.
    // Given: an unmapped cell far longer than the stored-text cap.
    // When: the row is validated.
    // Then: the issue value, message, and summary entry are truncated.
    const truncatedLength = 100;
    const maxRowErrorMessageLength = 255;
    const longValue = 'x'.repeat(300);
    const { issues, summary } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', marketing_opt_in: longValue }],
      headers: ['email', 'marketing_opt_in'],
      config,
    });
    const expectedStoredValue = `${'x'.repeat(truncatedLength)}...`;
    expect(issues).toHaveLength(1);
    expect(issues[0]!.value).toBe(expectedStoredValue);
    expect(issues[0]!.message.length).toBeLessThanOrEqual(maxRowErrorMessageLength);
    expect(issues[0]!.message).not.toContain(longValue);
    expect(summary.unmappedValues).toEqual([
      { column: 'marketing_opt_in', value: expectedStoredValue },
    ]);
  });

  it('blames the purpose column, not an identifier column, for a missing enabled value', () => {
    // Why: identifier columns never set an enabled value, so naming one
    //   in the issue sends the customer to the wrong column.
    // Given: the identifier column also mapped as a purpose column,
    //   listed first, and the real purpose cell empty.
    // When: a mapped preference row is validated.
    // Then: the missing-enabled issue names the real purpose column.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: '',
          news_frequency: 'weekly',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'news_frequency'],
      config: {
        ...config,
        columnToPurposeName: {
          email: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true },
          },
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, '': null },
          },
          news_frequency: {
            purpose: 'Marketing',
            preference: 'NewsFrequency',
            valueMapping: { weekly: 'WEEKLY' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'marketing_opt_in',
      code: 'missing-purpose-enabled',
    });
  });

  it('still flags a missing enabled value when an identifier purpose column is absent from the header', () => {
    // Why: the missing-enabled check must not be skipped just because
    //   an identifier column that also maps as a purpose is absent.
    // Given: no email header, an empty real purpose cell, and a mapped
    //   preference cell.
    // When: the row is validated.
    // Then: the missing-enabled issue is still recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [{ marketing_opt_in: '', news_frequency: 'weekly' }],
      headers: ['marketing_opt_in', 'news_frequency'],
      config: {
        ...config,
        columnToPurposeName: {
          email: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true },
          },
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, '': null },
          },
          news_frequency: {
            purpose: 'Marketing',
            preference: 'NewsFrequency',
            valueMapping: { weekly: 'WEEKLY' },
          },
        },
      },
    });
    expect(issues.filter(({ code }) => code === 'missing-purpose-enabled')).toHaveLength(1);
    expect(issues.find(({ code }) => code === 'missing-purpose-enabled')).toMatchObject({
      column: 'marketing_opt_in',
    });
  });

  it('uses the parsed header list instead of row keys', () => {
    // Why: the parser gives every row the same keys as the header, so
    //   extra keys on a hand-built row are not file columns.
    // Given: a row carrying a key that is not in the header list.
    // When: the row is validated.
    // Then: no unmapped-column issue is recorded for the extra key.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'true',
          surprise: 'x',
        },
      ],
      headers: ['email', 'marketing_opt_in'],
      config,
    });
    expect(issues).toEqual([]);
  });

  it('leaves header text out of issues and the summary when an identifier column is missing', () => {
    // Why: with no header row, the first person's data becomes the
    //   headers, and their values must not reach the backend summary.
    // Given: headers taken from a data row, with no email column.
    // When: the rows are validated.
    // Then: the missing identifier is flagged and no cell text appears.
    const { issues, summary } = validatePreferenceImportRows({
      rows: [
        {
          'person@example.com': 'other@example.com',
          yes: 'true',
        },
      ],
      headers: ['person@example.com', 'yes'],
      config,
    });
    expect(issues.filter(({ code }) => code === 'missing-identifier')).toHaveLength(1);
    expect(issues.filter(({ code }) => code === 'unmapped-column')).toHaveLength(0);
    expect(JSON.stringify({ issues, summary })).not.toContain('@example.com');
  });

  it('flags a missing identifier only when every identifier cell in the row is empty', () => {
    // Why: a row with one usable identifier maps fine, so an empty
    //   optional identifier column alone must not block it.
    // Given: one row missing only the phone identifier and one row
    //   missing every identifier.
    // When: the rows are validated.
    // Then: only the fully-empty row is flagged, once per column.
    const { issues, summary } = validatePreferenceImportRows({
      rows: [
        { email: 'a@example.com', phone: '', marketing_opt_in: 'true' },
        { email: '', phone: '', marketing_opt_in: 'true' },
      ],
      headers: ['email', 'phone', 'marketing_opt_in'],
      config: {
        ...config,
        columnToIdentifier: {
          email: { name: 'email', isUniqueOnPreferenceStore: true },
          phone: { name: 'phone', isUniqueOnPreferenceStore: false },
        },
      },
    });
    expect(issues).toHaveLength(2);
    expect(summary.byCode).toEqual({ 'missing-identifier': 2 });
    expect(summary.columnsWithIssues).toEqual(['email', 'phone']);
  });

  it('caps the finished issue message at 255 characters', () => {
    // Why: messages land in a 255-character row-error column, and long
    //   column names alone can overflow it.
    // Given: a header name longer than the message column.
    // When: the row is validated.
    // Then: the unmapped-column message is capped at 255 characters.
    const maxMessageLength = 255;
    const longHeader = 'x'.repeat(300);
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', [longHeader]: 'v' }],
      headers: ['email', longHeader],
      config,
    });
    const unmappedColumnIssue = issues.find(({ code }) => code === 'unmapped-column');
    expect(unmappedColumnIssue).not.toBeUndefined();
    expect(unmappedColumnIssue!.message).toHaveLength(maxMessageLength);
  });

  it('keeps a token that is null-like text but mapped in the config', () => {
    // Why: dropping a mapped token would silently lose a choice the
    //   customer made, with no issue to show for it.
    // Given: a cell whose first token looks null-like but maps to a
    //   string in the config.
    // When: the row is validated.
    // Then: no issue is recorded for the cell.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          channels: 'na,eu',
          marketing_opt_in: 'true',
        },
      ],
      headers: ['email', 'channels', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { na: 'NA', eu: 'EU' },
          },
        },
      },
    });
    expect(issues).toEqual([]);
  });

  it('rejects an option slug cell in both validation and mapping', () => {
    // Why: validation and mapping must agree on one row, so a slug
    //   with no config mapping is flagged and throws, never half-passes.
    // Given: topic metadata whose option slug is not in the mapping.
    // When: the same row runs through validation and mapping.
    // Then: validation flags the cell and mapping throws.
    const preferenceTopics: PreferenceTopicLike[] = [
      {
        purpose: 'Marketing',
        slug: 'ContactChannels',
        type: PreferenceTopicType.Select,
      },
    ];
    const row = {
      email: 'a@example.com',
      channels: 'EMAIL',
      marketing_opt_in: 'true',
    };
    const slugConfig: PreferenceImportConfig = {
      ...config,
      columnToPurposeName: {
        marketing_opt_in: {
          purpose: 'Marketing',
          preference: null,
          valueMapping: { true: true, false: false },
        },
        channels: {
          purpose: 'Marketing',
          preference: 'ContactChannels',
          valueMapping: { email: 'EMAIL' },
        },
      },
    };
    const { issues } = validatePreferenceImportRows({
      rows: [row],
      headers: ['email', 'channels', 'marketing_opt_in'],
      config: slugConfig,
      preferenceTopics,
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'channels',
      code: 'unmapped-value',
    });
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row,
        config: slugConfig,
        importCreatedAt: '2026-01-15T10:00:00.000Z',
        preferenceTopics,
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('No preference mapping found');
  });

  it('accepts a full-cell mapping on a multi-select topic', () => {
    // Why: validation must score multi-select cells by the same cell
    //   resolution the mapper uses, not per-token mappings alone.
    // Given: a multi-select topic whose cell only maps as a whole.
    // When: the row is validated with topics.
    // Then: no issue is recorded for the cell.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          channels: 'sms,email',
          marketing_opt_in: 'true',
        },
      ],
      headers: ['email', 'channels', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { 'sms,email': 'BOTH' },
          },
        },
      },
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
    });
    expect(issues).toEqual([]);
  });

  it('flags a boolean-mapped token on a multi-select topic', () => {
    // Why: a boolean token mapping cannot become a select value, so
    //   the cell resolution is unmapped and validation must say so.
    // Given: a multi-select cell with one boolean-mapped token.
    // When: the row is validated with topics.
    // Then: the token is an unmapped-token issue.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          channels: 'sms,email',
          marketing_opt_in: 'true',
        },
      ],
      headers: ['email', 'channels', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { sms: true, email: 'EMAIL' },
          },
        },
      },
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'channels',
      code: 'unmapped-token',
    });
    expect(issues[0]!.message).toContain('"sms"');
  });

  it('flags a null-like purpose cell with an explicit non-boolean mapping', () => {
    // Why: an explicit mapping for null-like text still has to be a
    //   boolean on a purpose column, or mapping throws on the row.
    // Given: a purpose cell holding "null" mapped to a string.
    // When: the row is validated.
    // Then: the cell is an unmapped-value issue.
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', marketing_opt_in: 'null' }],
      headers: ['email', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, null: 'YES' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'marketing_opt_in',
      code: 'unmapped-value',
      value: 'null',
    });
  });

  it('uses parser row numbers so errors point at the right file line', () => {
    // Why: skipped blank lines still occupy lines in the customer's
    //   file, so later errors must count them.
    // Given: a row after a skipped blank line, at file line 3.
    // When: the row is validated with its parser row number.
    // Then: the issue carries the original file row number.
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', marketing_opt_in: 'maybe' }],
      headers: ['email', 'marketing_opt_in'],
      rowNumbers: [3],
      config,
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      rowNumber: 3,
      column: 'marketing_opt_in',
      code: 'unmapped-value',
    });
  });

  it('flags a single-token cell mapped to a boolean on a multi-select topic', () => {
    // Why: a one-token cell mapped as a whole to a boolean resolves as a
    //   boolean, which the mapper cannot turn into select values, so
    //   validation must flag it like a boolean token in a longer cell.
    // Given: a multi-select cell whose only token maps to true.
    // When: the row is validated with topics.
    // Then: the cell is an unmapped-token issue naming the token.
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', channels: 'sms', marketing_opt_in: 'true' }],
      headers: ['email', 'channels', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { sms: true },
          },
        },
      },
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'channels',
      code: 'unmapped-token',
    });
    expect(issues[0]!.message).toContain('"sms"');
  });

  it('flags a string-mapped cell on a boolean topic', () => {
    // Why: the mapper throws when a boolean topic resolves to a string,
    //   so validation must flag the same cell instead of passing it.
    // Given: a boolean topic whose cell maps to a string.
    // When: the row is validated with topics.
    // Then: the cell is an unmapped-value issue.
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', flags: 'yes', marketing_opt_in: 'true' }],
      headers: ['email', 'flags', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          flags: {
            purpose: 'Marketing',
            preference: 'Flags',
            valueMapping: { yes: 'YES' },
          },
        },
      },
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'Flags',
          type: PreferenceTopicType.Boolean,
        },
      ],
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'flags',
      code: 'unmapped-value',
    });
    expect(issues[0]!.message).toContain('non-boolean');
  });

  it('flags a boolean-mapped cell on a select topic', () => {
    // Why: the mapper throws when a select topic resolves to a boolean,
    //   so validation must flag the same cell instead of passing it.
    // Given: a select topic whose cell maps to a boolean.
    // When: the row is validated with topics.
    // Then: the cell is an unmapped-value issue.
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', frequency: 'weekly', marketing_opt_in: 'true' }],
      headers: ['email', 'frequency', 'marketing_opt_in'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          frequency: {
            purpose: 'Marketing',
            preference: 'Frequency',
            valueMapping: { weekly: true },
          },
        },
      },
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'Frequency',
          type: PreferenceTopicType.Select,
        },
      ],
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      column: 'frequency',
      code: 'unmapped-value',
    });
    expect(issues[0]!.message).toContain('non-string');
  });

  it('flags two purpose columns that enable the same purpose differently', () => {
    // Why: mapping keeps only the last enabled value, so conflicting
    //   purpose cells must fail validation instead of silently winning.
    // Given: two purpose columns for one purpose with opposite values.
    // When: the row is validated.
    // Then: one conflicting-purpose-value issue names the second column.
    const { issues } = validatePreferenceImportRows({
      rows: [{ email: 'a@example.com', opt_in_a: 'true', opt_in_b: 'false' }],
      headers: ['email', 'opt_in_a', 'opt_in_b'],
      config: {
        ...config,
        columnToPurposeName: {
          opt_in_a: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          opt_in_b: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      rowNumber: 2,
      column: 'opt_in_b',
      code: 'conflicting-purpose-value',
    });
  });
});

describe('validatePreferenceCsvRowsAgainstConfig', () => {
  it('builds headers from row keys and numbers the first data row as row 2', () => {
    // Why: positional callers pass no header list, so the adapter must
    //   derive headers from row keys and keep the stored row model where
    //   the header is row 1 and the first data row is row 2.
    // Given: rows with an extra unmapped key and an unmapped value.
    // When: the rows are validated through the positional entry point.
    // Then: the header issue is row 1 and the data issue is row 2.
    const { issues } = validatePreferenceCsvRowsAgainstConfig(
      [{ email: 'a@example.com', marketing_opt_in: 'maybe', extra: 'x' }],
      config,
    );
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rowNumber: 1, column: 'extra', code: 'unmapped-column' }),
        expect.objectContaining({
          rowNumber: 2,
          column: 'marketing_opt_in',
          code: 'unmapped-value',
        }),
      ]),
    );
  });

  it('converts loaded topic purposes before routing multi-select cells', () => {
    // Why: loaded topics carry a purpose object while the validator
    //   matches purposes as slugs, so the adapter must convert them or
    //   multi-select routing (and its per-token issues) is lost.
    // Given: a multi-select cell with a boolean-mapped token.
    // When: the rows are validated with the topic purpose loaded as an
    //   object and as a slug string.
    // Then: both forms flag the token as unmapped.
    const multiConfig: PreferenceImportConfig = {
      ...config,
      columnToPurposeName: {
        marketing_opt_in: {
          purpose: 'Marketing',
          preference: null,
          valueMapping: { true: true, false: false },
        },
        channels: {
          purpose: 'Marketing',
          preference: 'ContactChannels',
          valueMapping: { sms: true, email: 'EMAIL' },
        },
      },
    };
    const rows = [{ email: 'a@example.com', channels: 'sms,email', marketing_opt_in: 'true' }];
    const loaded = validatePreferenceCsvRowsAgainstConfig(rows, multiConfig, {
      preferenceTopics: [
        {
          purpose: { trackingType: 'Marketing' },
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
    });
    expect(loaded.issues).toHaveLength(1);
    expect(loaded.issues[0]).toMatchObject({
      column: 'channels',
      code: 'unmapped-token',
    });
    const slugged = validatePreferenceCsvRowsAgainstConfig(rows, multiConfig, {
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
    });
    expect(slugged.issues).toHaveLength(1);
    expect(slugged.issues[0]).toMatchObject({
      column: 'channels',
      code: 'unmapped-token',
    });
  });

  it('does not flag a missing enabled value when the mapped choice trims to empty', () => {
    // Why: the mapper drops blank choices and omits the purpose entry, so
    //   a blank mapped choice must not count as a purpose entry here.
    // Given: a preference cell whose mapping value is whitespace only and
    //   a purpose column mapped to null.
    // When: the row is validated.
    // Then: no issues are recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: '',
          news_frequency: 'weekly',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'news_frequency'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, '': null },
          },
          news_frequency: {
            purpose: 'Marketing',
            preference: 'NewsFrequency',
            valueMapping: { weekly: '   ' },
          },
        },
      },
    });
    expect(issues).toEqual([]);
  });

  it('does not flag a missing enabled value when every mapped token trims to empty', () => {
    // Why: a multi-select cell whose tokens all map to blank values omits
    //   the purpose entry in the mapper, like a null-like cell.
    // Given: a multi-select topic whose token mappings are whitespace.
    // When: the row is validated.
    // Then: no issues are recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: '',
          channels: 'email,sms',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'channels'],
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, '': null },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: ' ', sms: '  ' },
          },
        },
      },
    });
    expect(issues).toEqual([]);
  });

  it('flags two columns that disagree on the same single-select topic', () => {
    // Why: the mapper throws on conflicting topic values, so validation
    //   must flag the row instead of returning a clean summary.
    // Given: two columns for one select topic mapping to different values.
    // When: the row is validated.
    // Then: one conflicting-value issue is recorded for the second column.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'true',
          channels: 'email',
          channels_alt: 'sms',
        },
        {
          email: 'b@example.com',
          marketing_opt_in: 'true',
          channels: 'email',
          channels_alt: 'email',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'channels', 'channels_alt'],
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.Select,
        },
      ],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
          channels_alt: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      rowNumber: 2,
      column: 'channels_alt',
      code: 'conflicting-value',
    });
  });

  it('flags multiple values for a known single-select topic', () => {
    // Why: the mapper throws when one cell maps to several values for a
    //   single-select topic, so validation must flag it.
    // Given: a select topic cell mapping two tokens to distinct values.
    // When: the row is validated.
    // Then: one conflicting-value issue is recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'true',
          channels: 'email,sms',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'channels'],
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.Select,
        },
      ],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      rowNumber: 2,
      column: 'channels',
      code: 'conflicting-value',
    });
  });

  it('merges two columns for the same multi-select topic without an issue', () => {
    // Why: the mapper merges multi-select values from a second column for
    //   the same topic, so validation must not call that a conflict.
    // Given: two columns for one multi-select topic with distinct values.
    // When: the row is validated.
    // Then: no issues are recorded.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'true',
          channels: 'email',
          channels_alt: 'sms',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'channels', 'channels_alt'],
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
          channels_alt: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
    });
    expect(issues).toEqual([]);
  });

  it('flags two columns that disagree on a topic when no topics are loaded', () => {
    // Why: the mapper throws on disagreeing columns for the same topic
    //   even without topic metadata, so validation must flag it too.
    // Given: two columns for one topic mapping to different values and no
    //   preferenceTopics argument.
    // When: the row is validated.
    // Then: one conflicting-value issue is recorded for the second column,
    //   and a row where both columns agree stays clean.
    const { issues } = validatePreferenceImportRows({
      rows: [
        {
          email: 'a@example.com',
          marketing_opt_in: 'true',
          channels: 'email',
          channels_alt: 'sms',
        },
        {
          email: 'b@example.com',
          marketing_opt_in: 'true',
          channels: 'email',
          channels_alt: 'email',
        },
      ],
      headers: ['email', 'marketing_opt_in', 'channels', 'channels_alt'],
      config: {
        ...config,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false },
          },
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
          channels_alt: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      rowNumber: 2,
      column: 'channels_alt',
      code: 'conflicting-value',
    });
  });

  it('agrees with the mapper on conflicting and agreeing topic columns', () => {
    // Why: validation and mapping must reject the same rows, or upload
    //   accepts a part that processing then fails row by row.
    // Given: two columns for one select topic.
    // When: a row disagrees and another agrees.
    // Then: validation flags only the disagreeing row, and the mapper
    //   throws only for that row.
    const topicConfig: PreferenceImportConfig = {
      ...config,
      columnToPurposeName: {
        marketing_opt_in: {
          purpose: 'Marketing',
          preference: null,
          valueMapping: { true: true, false: false },
        },
        channels: {
          purpose: 'Marketing',
          preference: 'ContactChannels',
          valueMapping: { email: 'EMAIL', sms: 'SMS' },
        },
        channels_alt: {
          purpose: 'Marketing',
          preference: 'ContactChannels',
          valueMapping: { email: 'EMAIL', sms: 'SMS' },
        },
      },
    };
    const topics: PreferenceTopicLike[] = [
      {
        purpose: 'Marketing',
        slug: 'ContactChannels',
        type: PreferenceTopicType.Select,
      },
    ];
    const headers = ['email', 'marketing_opt_in', 'channels', 'channels_alt'];
    const disagreeingRow = {
      email: 'a@example.com',
      marketing_opt_in: 'true',
      channels: 'email',
      channels_alt: 'sms',
    };
    const agreeingRow = { ...disagreeingRow, channels_alt: 'email' };

    const { issues } = validatePreferenceImportRows({
      rows: [disagreeingRow, agreeingRow],
      headers,
      config: topicConfig,
      preferenceTopics: topics,
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ rowNumber: 2, code: 'conflicting-value' });
    expect(() =>
      mapPreferenceRowToUpdate({
        row: disagreeingRow,
        config: topicConfig,
        importCreatedAt: '2026-01-15T10:00:00.000Z',
        preferenceTopics: topics,
      }),
    ).toThrow('Conflicting values for preference "ContactChannels"');
    expect(
      mapPreferenceRowToUpdate({
        row: agreeingRow,
        config: topicConfig,
        importCreatedAt: '2026-01-15T10:00:00.000Z',
        preferenceTopics: topics,
      }).purposes,
    ).toHaveLength(1);
  });
});
