import { PreferenceTopicType } from '@transcend-io/privacy-types';
import { describe, expect, it } from 'vitest';

import { mapPreferenceRowToUpdate } from '../mapPreferenceRowToUpdate.js';
import type { PreferenceImportConfig } from '../preferenceImportConfig.js';

const IMPORT_CREATED_AT = '2026-01-15T10:00:00.000Z';

const baseConfig: PreferenceImportConfig = {
  partition: 'preference-store',
  columnToIdentifier: {
    email: { name: 'email', isUniqueOnPreferenceStore: true },
  },
  columnToPurposeName: {
    marketing_opt_in: {
      purpose: 'Marketing',
      preference: null,
      valueMapping: { true: true, false: false, '': null },
    },
    news_frequency: {
      purpose: 'Marketing',
      preference: 'NewsFrequency',
      valueMapping: { daily: 'DAILY', weekly: 'WEEKLY', '': null },
    },
    channels: {
      purpose: 'Marketing',
      preference: 'ContactChannels',
      valueMapping: { email: 'EMAIL', sms: 'SMS', phone: 'PHONE' },
    },
    product_alerts: {
      purpose: 'Marketing',
      preference: 'ProductAlerts',
      valueMapping: { yes: true, no: false, '': null },
    },
  },
  skipWorkflowTriggers: true,
};

describe('mapPreferenceRowToUpdate', () => {
  it('maps a purpose boolean, a select slug, and identifiers', () => {
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: 'weekly',
        channels: 'email',
        product_alerts: 'yes',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.partition).toBe('preference-store');
    expect(item.identifiers).toEqual([{ name: 'email', value: 'person@example.com' }]);
    expect(item.purposes).toHaveLength(1);
    const purpose = item.purposes![0]!;
    expect(purpose.purpose).toBe('Marketing');
    expect(purpose.enabled).toBe(true);
    expect(purpose.preferences).toEqual(
      expect.arrayContaining([
        { topic: 'NewsFrequency', choice: { selectValue: 'WEEKLY' } },
        { topic: 'ProductAlerts', choice: { booleanValue: true } },
      ]),
    );
  });

  it('falls back to the import creation time without a timestamp column', () => {
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'false',
        news_frequency: '',
        channels: '',
        product_alerts: '',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.timestamp).toBe(IMPORT_CREATED_AT);
    const purpose = item.purposes![0]!;
    expect(purpose.enabled).toBe(false);
    expect(purpose.preferences).toBeUndefined();
  });

  it('uses and normalizes the timestamp column value', () => {
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: '',
        product_alerts: '',
        consented_at: '2025-06-01',
      },
      config: { ...baseConfig, timestampColumn: 'consented_at' },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.timestamp).toBe('2025-06-01T00:00:00.000Z');
  });

  it('normalizes a timestamp offset written without a colon', () => {
    // Why: the accepted cell format allows offsets such as +0200, and
    //   the stored instant must be the UTC reading on every runtime.
    // Given: a timestamp cell with a colon-less UTC offset.
    // When: the row is mapped.
    // Then: the timestamp is converted to UTC.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: '',
        product_alerts: '',
        consented_at: '2025-06-01T12:00:00+0200',
      },
      config: { ...baseConfig, timestampColumn: 'consented_at' },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.timestamp).toBe('2025-06-01T10:00:00.000Z');
  });

  it('omits null-mapped purpose cells', () => {
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: '',
        functional_opt_in: 'yes',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { '': null, true: true },
          },
          functional_opt_in: {
            purpose: 'Functional',
            preference: null,
            valueMapping: { yes: true },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.purposes).toEqual([{ purpose: 'Functional', enabled: true }]);
  });

  it('maps comma-separated tokens to sorted select values', () => {
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'sms,email',
        product_alerts: '',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toContainEqual({
      topic: 'ContactChannels',
      choice: { selectValues: ['EMAIL', 'SMS'] },
    });
  });

  it('maps metadata, locale, birth date, and merge option from the config', () => {
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: '',
        product_alerts: '',
        crm_id: 'crm-1',
        lang: 'en-US',
        dob: '1990-05-01',
      },
      config: {
        ...baseConfig,
        columnToMetadata: { crm_id: { key: 'crmId' } },
        localeColumn: 'lang',
        birthDateColumn: 'dob',
        mergeRecordsOnConflict: false,
        sourceSystem: 'crm-import',
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.metadata).toEqual([{ key: 'crmId', value: 'crm-1' }]);
    expect(item.locale).toBe('en-US');
    expect(item.birthDate).toBe('1990-05-01');
    expect(item.options).toEqual({ mergeRecordsOnConflict: false });
    expect(item.purposes![0]!.sourceSystem).toBe('crm-import');
  });

  it('trims metadata cells before storing them', () => {
    // Why: identifier, locale, timestamp, and birth-date cells are
    //   trimmed, so a padded metadata value must not keep its padding
    //   or later lookups miss the trimmed text.
    // Given: a metadata cell padded with spaces.
    // When: the row is mapped.
    // Then: the stored metadata value is trimmed.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        crm_id: '  crm-1  ',
      },
      config: {
        ...baseConfig,
        columnToMetadata: { crm_id: { key: 'crmId' } },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.metadata).toEqual([{ key: 'crmId', value: 'crm-1' }]);
  });

  it('omits null-like purpose and preference cells instead of throwing', () => {
    // Why: the validator accepts null-like cells with no issue, so mapping
    //   must omit them too or accepted rows fail at write time.
    // Given: purpose and preference cells holding null-like text.
    // When: the row is mapped.
    // Then: those columns contribute nothing and no error is thrown.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'null',
        news_frequency: 'N/A',
        channels: 'undefined',
        product_alerts: 'na',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.purposes).toEqual([]);
  });

  it('drops null-like tokens from a comma-separated cell', () => {
    // Why: the validator accepts null-like tokens, so they must not stop
    //   the mapped tokens from becoming select values.
    // Given: a comma-separated cell with one null-like token.
    // When: the row is mapped.
    // Then: the surviving tokens map to sorted select values.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'sms,null,email',
        product_alerts: '',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toContainEqual({
      topic: 'ContactChannels',
      choice: { selectValues: ['EMAIL', 'SMS'] },
    });
  });

  it('maps a cell whose only surviving token maps after null-like tokens drop', () => {
    // Why: one mapped token plus a null-like token is a single-value cell.
    // Given: a cell holding one mapped token and one null-like token.
    // When: the row is mapped.
    // Then: the surviving token becomes the select value.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'email,n/a',
        product_alerts: '',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toContainEqual({
      topic: 'ContactChannels',
      choice: { selectValue: 'EMAIL' },
    });
  });

  it('omits null-like metadata, locale, birth date, and timestamp cells', () => {
    // Why: these columns carry no validator issue for null-like text, so
    //   mapping must treat that text as no data instead of failing or
    //   storing the literal text.
    // Given: metadata, locale, birth date, and timestamp cells holding
    //   null-like text.
    // When: the row is mapped.
    // Then: all four are omitted and the timestamp falls back to the
    //   import creation time.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: '',
        product_alerts: '',
        crm_id: 'null',
        lang: 'n/a',
        dob: 'null',
        consented_at: 'undefined',
      },
      config: {
        ...baseConfig,
        columnToMetadata: { crm_id: { key: 'crmId' } },
        localeColumn: 'lang',
        birthDateColumn: 'dob',
        timestampColumn: 'consented_at',
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.metadata).toBeUndefined();
    expect(item.locale).toBeUndefined();
    expect(item.birthDate).toBeUndefined();
    expect(item.timestamp).toBe(IMPORT_CREATED_AT);
  });

  it('throws on an unmapped value without the cell identifier values', () => {
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'secret-person@example.com',
          marketing_opt_in: 'true',
          news_frequency: 'hourly',
          channels: '',
          product_alerts: '',
        },
        config: baseConfig,
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('No preference mapping found');
    expect(message).not.toContain('secret-person@example.com');
  });

  it('throws when a purpose has preferences but no enabled mapping', () => {
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: '',
          news_frequency: 'daily',
          channels: '',
          product_alerts: '',
        },
        config: baseConfig,
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('purpose.enabled');
  });

  it('uses a full-cell string mapping instead of splitting its tokens', () => {
    // Why: an explicit mapping for the whole cell must win over token
    //   splitting, as a boolean full-cell mapping already does.
    // Given: a cell whose full text and each token both map to strings.
    // When: the row is mapped.
    // Then: the full-cell string is the single select value.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'sms,email',
        product_alerts: '',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          ...baseConfig.columnToPurposeName,
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { 'sms,email': 'BOTH', email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toEqual([
      { topic: 'ContactChannels', choice: { selectValue: 'BOTH' } },
    ]);
  });

  it('reads a timeless datetime as UTC on a non-UTC host', () => {
    // Why: a datetime with no offset has no zone in the cell, so the
    //   host timezone must not shift the stored instant.
    // Given: a non-UTC host timezone and a timeless datetime cell.
    // When: the row is mapped.
    // Then: the timestamp is the UTC reading of the cell.
    const previousTimeZone = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      const item = mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          news_frequency: '',
          channels: '',
          product_alerts: '',
          consented_at: '2025-06-01T12:00:00',
        },
        config: { ...baseConfig, timestampColumn: 'consented_at' },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
      expect(item.timestamp).toBe('2025-06-01T12:00:00.000Z');
    } finally {
      if (previousTimeZone === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = previousTimeZone;
      }
    }
  });

  it('maps purpose and preference cells with surrounding whitespace', () => {
    // Why: comma tokens are trimmed before lookup, so whole cells with
    //   surrounding whitespace must resolve through the same mappings.
    // Given: purpose and preference cells padded with spaces.
    // When: the row is mapped.
    // Then: the trimmed values map to the enabled flag and select value.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: ' true ',
        news_frequency: ' weekly ',
        channels: '',
        product_alerts: '',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.enabled).toBe(true);
    expect(purpose.preferences).toContainEqual({
      topic: 'NewsFrequency',
      choice: { selectValue: 'WEEKLY' },
    });
  });

  it('ignores a purpose mapping on an identifier column', () => {
    // Why: identifier columns carry identifiers only, and mapping one as
    //   a purpose would put identifier text in the thrown error.
    // Given: the email column also appears in the purpose mapping with a
    //   value the email cell does not match.
    // When: the row is mapped.
    // Then: the email purpose column is skipped and the row maps.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: '',
        product_alerts: '',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          ...baseConfig.columnToPurposeName,
          email: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.identifiers).toEqual([{ name: 'email', value: 'person@example.com' }]);
    expect(item.purposes).toEqual([{ purpose: 'Marketing', enabled: true }]);
  });

  it('throws on an invalid birth date', () => {
    // Why: validation flags the same cells, so mapping must keep
    //   rejecting birth dates outside the accepted formats.
    // Given: a birth date cell whose day does not exist in that month.
    // When: the row is mapped.
    // Then: mapping throws instead of storing the value.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          news_frequency: '',
          channels: '',
          product_alerts: '',
          dob: '1990-02-31',
        },
        config: { ...baseConfig, birthDateColumn: 'dob' },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('Invalid birthDate value');
  });

  it('sends selectValues for a single choice on a multi-select topic', () => {
    // Why: Preference Management expects the array shape for
    //   multi-select topics even when only one option was picked.
    // Given: topic metadata marking the channels topic multi-select and
    //   a cell holding one mapped choice.
    // When: the row is mapped with topics.
    // Then: the choice is a one-element selectValues array.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'sms',
        product_alerts: '',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toEqual([
      { topic: 'ContactChannels', choice: { selectValues: ['SMS'] } },
    ]);
  });

  it('sends a full-cell mapping as selectValues on a multi-select topic', () => {
    // Why: multi-select topics always take the array shape, including
    //   when the whole cell maps through one config entry.
    // Given: topic metadata marking the topic multi-select and a cell
    //   whose full text maps to one string.
    // When: the row is mapped with topics.
    // Then: the mapped string is a one-element selectValues array.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'sms,email',
        product_alerts: '',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          ...baseConfig.columnToPurposeName,
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { 'sms,email': 'BOTH', email: 'EMAIL', sms: 'SMS' },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toEqual([
      { topic: 'ContactChannels', choice: { selectValues: ['BOTH'] } },
    ]);
  });

  it('trims identifier cells and drops blank or null-like ones', () => {
    // Why: a null-like identifier cell carries no usable identifier and
    //   must not become a shared record key.
    // Given: a padded email cell and a null-like custom identifier cell.
    // When: the row is mapped.
    // Then: only the trimmed email identifier remains.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: ' person@example.com ',
        member_id: 'null',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: '',
        product_alerts: '',
      },
      config: {
        ...baseConfig,
        columnToIdentifier: {
          email: { name: 'email', isUniqueOnPreferenceStore: true },
          member_id: { name: 'memberId', isUniqueOnPreferenceStore: false },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.identifiers).toEqual([{ name: 'email', value: 'person@example.com' }]);
  });

  it('throws when every identifier cell is blank or null-like', () => {
    // Why: an update with no identifiers has no subject to write to,
    //   so the row must fail instead of emitting a keyless update.
    // Given: the only identifier cell holds null-like text.
    // When: the row is mapped.
    // Then: mapping throws without carrying the cell text.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'n/a',
          marketing_opt_in: 'true',
        },
        config: baseConfig,
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('no preference store identifiers');
    expect(message).not.toContain('n/a');
  });

  it('throws on a cell that names an inherited Object property', () => {
    // Why: a cell holding "constructor" must not resolve through the
    //   Object prototype to a phantom mapping, and the error must not
    //   carry the cell text.
    // Given: a preference cell containing an inherited property name.
    // When: the row is mapped.
    // Then: mapping throws the plain unmapped error without the value.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          news_frequency: '',
          channels: 'constructor',
          product_alerts: '',
        },
        config: baseConfig,
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('No preference mapping found');
    expect(message).not.toContain('constructor');
  });

  it('deduplicates mapped select values', () => {
    // Why: sending the same option twice can fail the write or store a
    //   repeated choice the customer never picked twice.
    // Given: a cell repeating one mapped token.
    // When: the row is mapped.
    // Then: the option appears once in selectValues.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'email,email',
        product_alerts: '',
      },
      config: baseConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toEqual([
      { topic: 'ContactChannels', choice: { selectValues: ['EMAIL'] } },
    ]);
  });

  it('throws when the configured timestamp column is missing from the row', () => {
    // Why: falling back to the import time for a missing column would
    //   make old consent look newer than it is.
    // Given: a timestamp column in the config but absent from the row.
    // When: the row is mapped.
    // Then: mapping throws instead of using the import time.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          news_frequency: '',
          channels: '',
          product_alerts: '',
        },
        config: { ...baseConfig, timestampColumn: 'consented_at' },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('Invalid timestamp');
  });

  it('throws on a timestamp calendar date that does not exist', () => {
    // Why: a rolled-over date stores a different consent time than the
    //   customer wrote.
    // Given: a February 30 timestamp cell.
    // When: the row is mapped.
    // Then: mapping throws instead of storing the rolled-over date.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          news_frequency: '',
          channels: '',
          product_alerts: '',
          consented_at: '2025-02-30',
        },
        config: { ...baseConfig, timestampColumn: 'consented_at' },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('Invalid timestamp');
  });

  it('does not let a __proto__ purpose pollute later rows', () => {
    // Why: a purpose named __proto__ must stay inside this row's result
    //   instead of writing onto the shared Object prototype.
    // Given: a purpose column whose purpose slug is __proto__.
    // When: a true row and then an empty row are mapped.
    // Then: the first maps only its own purpose, the prototype stays
    //   clean, and the empty row gets no enabled value from it.
    const protoConfig: PreferenceImportConfig = {
      ...baseConfig,
      columnToPurposeName: {
        marketing_opt_in: {
          purpose: '__proto__',
          preference: null,
          valueMapping: { true: true, false: false, '': null },
        },
        news_frequency: {
          purpose: '__proto__',
          preference: 'NewsFrequency',
          valueMapping: { weekly: 'WEEKLY', '': null },
        },
      },
    };
    const first = mapPreferenceRowToUpdate({
      row: { email: 'person@example.com', marketing_opt_in: 'true' },
      config: protoConfig,
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(first.purposes).toEqual([{ purpose: '__proto__', enabled: true }]);
    expect(({} as Record<string, unknown>)['enabled']).toBeUndefined();
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: '',
          news_frequency: 'weekly',
        },
        config: protoConfig,
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('purpose.enabled');
  });

  it('keeps a token that is null-like text but mapped in the config', () => {
    // Why: dropping a mapped token would silently lose a choice the
    //   customer made, with no error to show for it.
    // Given: a cell whose first token looks null-like but maps to a
    //   string in the config.
    // When: the row is mapped.
    // Then: both mapped choices are sent.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'na,eu',
        product_alerts: '',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          ...baseConfig.columnToPurposeName,
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { na: 'NA', eu: 'EU' },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toEqual([
      { topic: 'ContactChannels', choice: { selectValues: ['EU', 'NA'] } },
    ]);
  });

  it('drops mapped values that trim to empty from selectValues', () => {
    // Why: a blank choice must not be sent in selectValues when the
    //   single-value paths omit the same empty mapped value.
    // Given: tokens mapping to empty, whitespace, and a real value.
    // When: the row is mapped.
    // Then: only the real value is sent.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        news_frequency: '',
        channels: 'email,sms,phone',
        product_alerts: '',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          ...baseConfig.columnToPurposeName,
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: '', sms: 'SMS', phone: '  ' },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    const purpose = item.purposes![0]!;
    expect(purpose.preferences).toEqual([
      { topic: 'ContactChannels', choice: { selectValues: ['SMS'] } },
    ]);
  });

  it('omits a purpose whose mapped choices all trim to empty', () => {
    // Why: a purpose with no surviving choices and no enabled flag must
    //   be omitted like a null-like cell, not throw for a missing
    //   enabled value.
    // Given: a preference cell whose tokens all map to blank values
    //   and no purpose-level column sets enabled for that purpose.
    // When: the row is mapped.
    // Then: no purpose entry is emitted for the blank choices.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        channels: 'email,sms',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          channels: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { email: '', sms: '  ' },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.purposes).toEqual([]);
  });

  it('throws the plain unmapped error for a purpose cell naming an inherited property', () => {
    // Why: a cell holding "constructor" must not resolve through the
    //   Object prototype, and the error must not carry the cell text.
    // Given: a purpose cell containing an inherited property name.
    // When: the row is mapped.
    // Then: mapping throws the plain unmapped error without the value.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'constructor',
          news_frequency: '',
          channels: '',
          product_alerts: '',
        },
        config: baseConfig,
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('No preference mapping found');
    expect(message).not.toContain('constructor');
  });

  it('throws when two columns set different enabled values for one purpose', () => {
    // Why: a consent conflict must fail the row instead of letting the
    //   last column in config order silently decide an opt-in.
    // Given: two purpose columns for one purpose mapping to opposite
    //   booleans, with a row setting both.
    // When: the row is mapped.
    // Then: mapping throws without carrying cell text.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          optin_a: 'yes',
          optin_b: 'yes',
        },
        config: {
          ...baseConfig,
          columnToPurposeName: {
            optin_a: {
              purpose: 'Marketing',
              preference: null,
              valueMapping: { yes: true },
            },
            optin_b: {
              purpose: 'Marketing',
              preference: null,
              valueMapping: { yes: false },
            },
          },
        },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('Conflicting enabled values');
    expect(message).not.toContain('yes');
  });

  it('accepts two columns setting the same enabled value for one purpose', () => {
    // Why: columns that agree on enabled carry no conflict, so the
    //   purpose must still map.
    // Given: two purpose columns for one purpose mapping to the same
    //   boolean, with a row setting both.
    // When: the row is mapped.
    // Then: the purpose is enabled with no preferences.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        optin_a: 'yes',
        optin_b: 'yes',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          optin_a: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { yes: true },
          },
          optin_b: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { yes: true },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [],
    });
    expect(item.purposes).toEqual([{ purpose: 'Marketing', enabled: true }]);
  });

  it('merges two columns mapping to one multi-select topic', () => {
    // Why: separate columns for one multi-select topic must combine
    //   their choices, or Preference Management keeps only the last.
    // Given: SMS and email columns for one multi-select topic, both set.
    // When: the row is mapped.
    // Then: one entry carries the sorted union of both choices.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        sms_opt_in: 'yes',
        email_opt_in: 'yes',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, '': null },
          },
          sms_opt_in: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { yes: 'SMS' },
          },
          email_opt_in: {
            purpose: 'Marketing',
            preference: 'ContactChannels',
            valueMapping: { yes: 'EMAIL' },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'ContactChannels',
          type: PreferenceTopicType.MultiSelect,
        },
      ],
    });
    expect(item.purposes![0]!.preferences).toEqual([
      { topic: 'ContactChannels', choice: { selectValues: ['EMAIL', 'SMS'] } },
    ]);
  });

  it('throws when two columns conflict on one single-select topic', () => {
    // Why: two different values for one single-select topic cannot
    //   both be stored, and keeping only the last would lose a choice
    //   without failing the row.
    // Given: two columns for one single-select topic mapping the same
    //   cell text to different values.
    // When: the row is mapped.
    // Then: mapping throws without carrying cell text.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          freq_a: 'daily',
          freq_b: 'daily',
        },
        config: {
          ...baseConfig,
          columnToPurposeName: {
            marketing_opt_in: {
              purpose: 'Marketing',
              preference: null,
              valueMapping: { true: true, false: false, '': null },
            },
            freq_a: {
              purpose: 'Marketing',
              preference: 'NewsFrequency',
              valueMapping: { daily: 'DAILY' },
            },
            freq_b: {
              purpose: 'Marketing',
              preference: 'NewsFrequency',
              valueMapping: { daily: 'WEEKLY' },
            },
          },
        },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [
          {
            purpose: 'Marketing',
            slug: 'NewsFrequency',
            type: PreferenceTopicType.Select,
          },
        ],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('Conflicting values');
    expect(message).not.toContain('daily');
  });

  it('keeps one entry when two columns agree on one single-select topic', () => {
    // Why: columns that map to the same value carry no conflict, so
    //   the topic keeps a single entry instead of a duplicate.
    // Given: two columns for one single-select topic mapping the same
    //   cell text to the same value.
    // When: the row is mapped.
    // Then: one entry carries the shared value.
    const item = mapPreferenceRowToUpdate({
      row: {
        email: 'person@example.com',
        marketing_opt_in: 'true',
        freq_a: 'daily',
        freq_b: 'daily',
      },
      config: {
        ...baseConfig,
        columnToPurposeName: {
          marketing_opt_in: {
            purpose: 'Marketing',
            preference: null,
            valueMapping: { true: true, false: false, '': null },
          },
          freq_a: {
            purpose: 'Marketing',
            preference: 'NewsFrequency',
            valueMapping: { daily: 'DAILY' },
          },
          freq_b: {
            purpose: 'Marketing',
            preference: 'NewsFrequency',
            valueMapping: { daily: 'DAILY' },
          },
        },
      },
      importCreatedAt: IMPORT_CREATED_AT,
      preferenceTopics: [
        {
          purpose: 'Marketing',
          slug: 'NewsFrequency',
          type: PreferenceTopicType.Select,
        },
      ],
    });
    expect(item.purposes![0]!.preferences).toEqual([
      { topic: 'NewsFrequency', choice: { selectValue: 'DAILY' } },
    ]);
  });

  it('throws when several tokens survive on a single-select topic', () => {
    // Why: a single-select topic cannot store several values, so the
    //   row must fail at mapping instead of at Preference Management.
    // Given: a topic loaded as single-select and a two-token cell.
    // When: the row is mapped.
    // Then: mapping throws without carrying cell text.
    let message = '';
    try {
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          news_frequency: 'daily,weekly',
        },
        config: baseConfig,
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [
          {
            purpose: 'Marketing',
            slug: 'NewsFrequency',
            type: PreferenceTopicType.Select,
          },
        ],
      });
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('single-select topic');
    expect(message).not.toContain('daily');
  });

  it('throws when a boolean topic maps to a string value', () => {
    // Why: a boolean topic can only store booleanValue, so a string
    //   mapping must fail here instead of emitting selectValue.
    // Given: a topic loaded as boolean and a cell mapping to a string.
    // When: the row is mapped.
    // Then: mapping throws the boolean-mapping error.
    expect(() =>
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          product_alerts: 'yes',
        },
        config: {
          ...baseConfig,
          columnToPurposeName: {
            ...baseConfig.columnToPurposeName,
            product_alerts: {
              purpose: 'Marketing',
              preference: 'ProductAlerts',
              valueMapping: { yes: 'YES', no: 'NO' },
            },
          },
        },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [
          {
            purpose: 'Marketing',
            slug: 'ProductAlerts',
            type: PreferenceTopicType.Boolean,
          },
        ],
      }),
    ).toThrow(/expected a boolean mapping/);
  });

  it('throws when a select topic maps to a boolean value', () => {
    // Why: a select topic can only store selectValue, so a boolean
    //   mapping must fail here instead of emitting booleanValue.
    // Given: a topic loaded as select and a cell mapping to true.
    // When: the row is mapped.
    // Then: mapping throws the string-mapping error.
    expect(() =>
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          news_frequency: 'true',
        },
        config: {
          ...baseConfig,
          columnToPurposeName: {
            ...baseConfig.columnToPurposeName,
            news_frequency: {
              purpose: 'Marketing',
              preference: 'NewsFrequency',
              valueMapping: { true: true, false: false },
            },
          },
        },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [
          {
            purpose: 'Marketing',
            slug: 'NewsFrequency',
            type: PreferenceTopicType.Select,
          },
        ],
      }),
    ).toThrow(/expected a string mapping/);
  });

  it('throws when a multi-select topic maps to a boolean value', () => {
    // Why: a multi-select topic can only store selectValues, so a boolean
    //   mapping must fail here instead of emitting booleanValue.
    // Given: a topic loaded as multi-select and a cell mapping to true.
    // When: the row is mapped.
    // Then: mapping throws the string-mapping error.
    expect(() =>
      mapPreferenceRowToUpdate({
        row: {
          email: 'person@example.com',
          marketing_opt_in: 'true',
          channels: 'true',
        },
        config: {
          ...baseConfig,
          columnToPurposeName: {
            ...baseConfig.columnToPurposeName,
            channels: {
              purpose: 'Marketing',
              preference: 'ContactChannels',
              valueMapping: { true: true, false: false },
            },
          },
        },
        importCreatedAt: IMPORT_CREATED_AT,
        preferenceTopics: [
          {
            purpose: 'Marketing',
            slug: 'ContactChannels',
            type: PreferenceTopicType.MultiSelect,
          },
        ],
      }),
    ).toThrow(/expected a string mapping/);
  });
});
