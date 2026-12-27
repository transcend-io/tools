import { NONE_PREFERENCE_MAP } from '@transcend-io/preference-upload-core';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import type { Purpose } from '../../preference-management/fetchAllPurposes.js';
import { buildPendingUpdates, type BuildPendingParams } from '../buildPendingUpdates.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');

const baseParams: BuildPendingParams = {
  safe: {},
  conflicts: {},
  skipConflictUpdates: false,
  timestampColumn: 'ts',
  columnToPurposeName: {
    marketing: {
      purpose: 'Marketing',
      preference: null,
      valueMapping: { true: true, false: false },
    },
  },
  columnToIdentifier: {
    email: { name: 'email', isUniqueOnPreferenceStore: true },
    uid: { name: 'userId', isUniqueOnPreferenceStore: true },
  },
  preferenceTopics: [],
  purposes: [{ trackingType: 'Marketing' } as Purpose],
  partition: 'partition-1',
  workflowAttrs: [{ key: 'Source', values: ['transcend-cli'] }],
  isSilent: true,
  skipWorkflowTriggers: false,
  forceTriggerWorkflows: false,
};

const rowA = {
  email: 'a@example.com',
  uid: 'u-a',
  marketing: 'true',
  ts: '2025-01-01T00:00:00.000Z',
  source: 'web',
};

const rowB = {
  email: 'b@example.com',
  uid: 'u-b',
  marketing: 'false',
  ts: '2025-02-01T00:00:00.000Z',
  source: '',
};

describe('buildPendingUpdates', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('builds an update with all identifiers, timestamp, and workflow settings', () => {
    const out = buildPendingUpdates({ ...baseParams, safe: { 'a@example.com': rowA } });

    expect(Object.keys(out)).toEqual(['a@example.com']);
    expect(out['a@example.com']).toEqual({
      identifiers: [
        { name: 'email', value: 'a@example.com' },
        { name: 'userId', value: 'u-a' },
      ],
      partition: 'partition-1',
      timestamp: '2025-01-01T00:00:00.000Z',
      purposes: [
        expect.objectContaining({
          purpose: 'Marketing',
          enabled: true,
          workflowSettings: {
            attributes: [{ key: 'Source', values: ['transcend-cli'] }],
            isSilent: true,
            skipWorkflowTrigger: false,
          },
        }),
      ],
    });
  });

  it('includes conflict rows unless skipConflictUpdates is set', () => {
    const conflicts: BuildPendingParams['conflicts'] = {
      'b@example.com': {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        record: {} as any,
        row: rowB,
      },
    };

    const withConflicts = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
      conflicts,
    });
    expect(Object.keys(withConflicts).sort()).toEqual(['a@example.com', 'b@example.com']);
    expect(withConflicts['b@example.com']!.purposes).toEqual([
      expect.objectContaining({ purpose: 'Marketing', enabled: false }),
    ]);

    const safeOnly = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
      conflicts,
      skipConflictUpdates: true,
    });
    expect(Object.keys(safeOnly)).toEqual(['a@example.com']);
  });

  it('uses the current time when no timestamp column is mapped', () => {
    const none = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
      timestampColumn: NONE_PREFERENCE_MAP,
    });
    expect(none['a@example.com']!.timestamp).toBe(NOW.toISOString());

    const missing = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
      timestampColumn: undefined,
    });
    expect(missing['a@example.com']!.timestamp).toBe(NOW.toISOString());
  });

  it('includes forceTriggerWorkflow in workflowSettings only when forceTriggerWorkflows is true', () => {
    const withForce = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
      forceTriggerWorkflows: true,
    });
    expect(withForce['a@example.com']).toEqual(
      expect.objectContaining({
        purposes: [
          expect.objectContaining({
            workflowSettings: {
              attributes: [{ key: 'Source', values: ['transcend-cli'] }],
              isSilent: true,
              skipWorkflowTrigger: false,
              forceTriggerWorkflow: true,
            },
          }),
        ],
      }),
    );
  });

  it('adds metadata only when mapped columns have values', () => {
    const out = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA, 'b@example.com': rowB },
      columnToMetadata: { source: { key: 'signupSource' } },
    });

    expect(out['a@example.com']!.metadata).toEqual([{ key: 'signupSource', value: 'web' }]);
    expect(out['b@example.com']).not.toHaveProperty('metadata');
  });

  it('stamps sourceSystem on every purpose only when provided', () => {
    const withSource = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
      sourceSystem: 'Adobe',
    });
    expect(withSource['a@example.com']!.purposes![0]!).toEqual(
      expect.objectContaining({ sourceSystem: 'Adobe' }),
    );

    const withoutSource = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
    });
    expect(withoutSource['a@example.com']!.purposes![0]!).not.toHaveProperty('sourceSystem');
  });

  it('sends options.mergeRecordsOnConflict only when defined', () => {
    const noMerge = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
    });
    expect(noMerge['a@example.com']).not.toHaveProperty('options');

    const mergeOnce = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowA },
      mergeRecordsOnConflict: false,
    });
    expect(mergeOnce['a@example.com']!.options).toEqual({ mergeRecordsOnConflict: false });
  });

  it('maps locale and birthDate columns and omits empty values', () => {
    const rowWithLocale = { ...rowA, localeCol: 'en-US', birthCol: '1990-05-17' };
    const rowEmpty = { ...rowB, localeCol: '', birthCol: '' };
    const out = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': rowWithLocale, 'b@example.com': rowEmpty },
      localeColumn: 'localeCol',
      birthDateColumn: 'birthCol',
    });

    expect(out['a@example.com']).toEqual(
      expect.objectContaining({ locale: 'en-US', birthDate: '1990-05-17' }),
    );
    expect(out['b@example.com']).not.toHaveProperty('locale');
    expect(out['b@example.com']).not.toHaveProperty('birthDate');
  });

  it('accepts YYYY-MM and MM-YYYY birth dates and rejects other formats', () => {
    const ym = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': { ...rowA, birthCol: '1990-05' } },
      birthDateColumn: 'birthCol',
    });
    expect(ym['a@example.com']).toEqual(expect.objectContaining({ birthDate: '1990-05' }));

    const my = buildPendingUpdates({
      ...baseParams,
      safe: { 'a@example.com': { ...rowA, birthCol: '05-1990' } },
      birthDateColumn: 'birthCol',
    });
    expect(my['a@example.com']).toEqual(expect.objectContaining({ birthDate: '05-1990' }));

    expect(() =>
      buildPendingUpdates({
        ...baseParams,
        safe: { 'a@example.com': { ...rowA, birthCol: '05/17/1990' } },
        birthDateColumn: 'birthCol',
      }),
    ).toThrow(/Invalid birthDate/);
  });

  it('rethrows mapping errors with the row position and no identifier', () => {
    let message = '';
    try {
      buildPendingUpdates({
        ...baseParams,
        safe: {
          'a@example.com': rowA,
          'b@example.com': { ...rowB, marketing: 'maybe' },
        },
      });
    } catch (err) {
      message = (err as Error).message;
    }

    expect(message).toContain('row 3');
    expect(message).toContain('No preference mapping found');
    expect(message).not.toContain('b@example.com');
  });

  it('rejects full birth dates with a day outside 01-31', () => {
    for (const bad of ['1990-02-99', '1990-05-00', '1990-05-32']) {
      expect(() =>
        buildPendingUpdates({
          ...baseParams,
          safe: { 'a@example.com': { ...rowA, birthCol: bad } },
          birthDateColumn: 'birthCol',
        }),
      ).toThrow(/Invalid birthDate/);
    }
  });
});
