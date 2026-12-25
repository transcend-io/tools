import { describe, it, expect } from 'vitest';

import { decodePreferenceImportConfig } from '../preferenceImportConfig.js';

const minimalConfig = {
  partition: 'eu',
  columnToIdentifier: {
    email_col: { name: 'email', isUniqueOnPreferenceStore: true },
  },
  columnToPurposeName: {
    marketing_col: {
      purpose: 'Marketing',
      preference: null,
      valueMapping: { true: true, false: false },
    },
  },
  skipWorkflowTriggers: true,
};

describe('decodePreferenceImportConfig', () => {
  it('decodes a minimal config with only the required fields', () => {
    const result = decodePreferenceImportConfig(minimalConfig);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.partition).toBe('eu');
      expect(result.data.skipWorkflowTriggers).toBe(true);
    }
  });

  it('decodes a config with every optional field set', () => {
    const result = decodePreferenceImportConfig({
      ...minimalConfig,
      timestampColumn: 'ts_col',
      columnToMetadata: { note_col: { key: 'note' } },
      columnsToIgnore: ['junk_col'],
      localeColumn: 'locale_col',
      birthDateColumn: 'birth_col',
      forceTriggerWorkflows: true,
      sourceSystem: 'crm-export',
      mergeRecordsOnConflict: false,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.timestampColumn).toBe('ts_col');
      expect(result.data.mergeRecordsOnConflict).toBe(false);
    }
  });

  it('rejects a config without the required skipWorkflowTriggers flag', () => {
    const withoutFlag: Record<string, unknown> = { ...minimalConfig };
    delete withoutFlag.skipWorkflowTriggers;
    const result = decodePreferenceImportConfig(withoutFlag);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.join(' ')).toContain('skipWorkflowTriggers');
    }
  });

  it('rejects wrongly typed fields with named errors', () => {
    const result = decodePreferenceImportConfig({ ...minimalConfig, partition: 42 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.join(' ')).toContain('partition');
    }
  });
});
