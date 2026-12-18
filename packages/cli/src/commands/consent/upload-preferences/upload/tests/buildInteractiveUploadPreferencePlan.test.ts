import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

const h = vi.hoisted(() => ({
  loadReferenceData: vi.fn(),
  readCsv: vi.fn(),
  parsePreferenceManagementCsvWithCache: vi.fn(),
  parseAttributesFromString: vi.fn(() => []),
}));

vi.mock('@transcend-io/sdk', () => ({
  loadReferenceData: (
    ...args: Parameters<typeof h.loadReferenceData>
  ): ReturnType<typeof h.loadReferenceData> => h.loadReferenceData(...args),
}));

vi.mock('../../../../../lib/requests/index.js', () => ({
  readCsv: (...args: Parameters<typeof h.readCsv>): ReturnType<typeof h.readCsv> =>
    h.readCsv(...args),
  parseAttributesFromString: (
    ...args: Parameters<typeof h.parseAttributesFromString>
  ): ReturnType<typeof h.parseAttributesFromString> => h.parseAttributesFromString(...args),
}));

vi.mock('../../../../../lib/preference-management/file-format/index.js', () => ({
  parsePreferenceManagementCsvWithCache: (
    ...args: Parameters<typeof h.parsePreferenceManagementCsvWithCache>
  ): ReturnType<typeof h.parsePreferenceManagementCsvWithCache> =>
    h.parsePreferenceManagementCsvWithCache(...args),
}));

import { buildInteractiveUploadPreferencePlan } from '../buildInteractiveUploadPreferencePlan.js';

describe('buildInteractiveUploadPreferencePlan', () => {
  const receipts = {
    getFailing: () => ({}),
    getPending: () => ({}),
    setPendingSafe: vi.fn(),
    setSkipped: vi.fn(),
    setPendingConflict: vi.fn(),
  };

  const schema = {
    state: { getValue: vi.fn(() => []) },
    getTimestampColumn: () => 'ts',
    getColumnToPurposeName: () => ({ purpose_col: 'marketing' }),
    getColumnToIdentifier: () => ({ email_col: { name: 'email', type: 'email' } }),
    getColumnToMetadata: () => ({}),
    getLocaleColumn: () => 'locale_col',
    getBirthDateColumn: () => 'birth_date_col',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    h.loadReferenceData.mockResolvedValue({
      purposes: [],
      preferenceTopics: [],
      identifiers: [],
    });
    h.readCsv.mockReturnValue([{ email_col: 'user@example.com', purpose_col: 'true' }]);
    h.parsePreferenceManagementCsvWithCache.mockResolvedValue({
      pendingSafeUpdates: { u1: { purposes: [] } },
      pendingConflictUpdates: {},
      skippedUpdates: { skipped: 1 },
    });
  });

  it('seeds receipts and snapshots schema mappings for upload', async () => {
    const plan = await buildInteractiveUploadPreferencePlan({
      client: {} as never,
      sombra: {} as never,
      file: '/data/prefs.csv',
      partition: 'partition-a',
      receipts: receipts as never,
      schema: schema as never,
      allowedIdentifierNames: ['email'],
      identifierColumns: ['email_col'],
      nonInteractive: true,
    });

    expect(h.loadReferenceData).toHaveBeenCalled();
    expect(h.readCsv).toHaveBeenCalledWith('/data/prefs.csv', expect.anything());
    expect(h.parsePreferenceManagementCsvWithCache).toHaveBeenCalled();
    expect(receipts.setPendingSafe).toHaveBeenCalled();
    expect(receipts.setSkipped).toHaveBeenCalledWith({ skipped: 1 });
    expect(receipts.setPendingConflict).toHaveBeenCalled();

    expect(plan.partition).toBe('partition-a');
    expect(plan.file).toBe('/data/prefs.csv');
    expect(plan.schema).toEqual({
      timestampColumn: 'ts',
      columnToPurposeName: { purpose_col: 'marketing' },
      columnToIdentifier: { email_col: { name: 'email', type: 'email' } },
      columnToMetadata: {},
      localeColumn: 'locale_col',
      birthDateColumn: 'birth_date_col',
    });
    expect(plan.result.pendingSafeUpdates).toEqual({ u1: { purposes: [] } });
  });
});
