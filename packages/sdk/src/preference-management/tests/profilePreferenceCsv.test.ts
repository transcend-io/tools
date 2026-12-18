import { describe, it, expect } from 'vitest';

import { PreferenceCsvValueShape, profilePreferenceCsvRows } from '../profilePreferenceCsv.js';

describe('profilePreferenceCsvRows', () => {
  it('unions headers in first-seen order across rows', () => {
    const profile = profilePreferenceCsvRows([
      { email: 'a@example.com', marketing: 'true' },
      { user_id: 'u-1', email: 'b@example.com' },
      { marketing: 'false', phone: '+1' },
    ]);

    expect(profile.headers).toEqual(['email', 'marketing', 'user_id', 'phone']);
    expect(profile.rowCount).toBe(3);
  });

  it('counts distinct trimmed values and trims before comparing', () => {
    const profile = profilePreferenceCsvRows([
      { marketing: ' true ' },
      { marketing: 'true' },
      { marketing: 'false' },
      {},
    ]);

    expect(profile.columns.marketing!.distinctCount).toBe(3);
    expect(profile.columns.marketing!.distinctValues).toEqual(['true', 'false', '']);
  });

  it('omits distinct values over the cap and keeps them at exactly the cap', () => {
    const rows = [{ topic: 'a' }, { topic: 'b' }, { topic: 'c' }];

    const overCap = profilePreferenceCsvRows(rows, { maxDistinctValuesPerColumn: 2 });
    expect(overCap.columns.topic!.distinctCount).toBe(3);
    expect(overCap.columns.topic!.distinctValues).toBeUndefined();

    const atCap = profilePreferenceCsvRows(rows, { maxDistinctValuesPerColumn: 3 });
    expect(atCap.columns.topic!.distinctValues).toEqual(['a', 'b', 'c']);
  });

  it('classifies boolean-like values before numeric ones', () => {
    const profile = profilePreferenceCsvRows([
      { flag: '1' },
      { flag: '0' },
      { flag: 'yes' },
      { flag: 'OFF' },
    ]);

    expect(profile.columns.flag!.shapes).toEqual({
      [PreferenceCsvValueShape.BooleanLike]: 4,
    });
  });

  it('classifies numeric, iso-date, email-like, empty, and other shapes', () => {
    const profile = profilePreferenceCsvRows([
      { value: '42' },
      { value: '-3.5' },
      { value: '2026-01-15' },
      { value: '2026-01-15T10:30:00Z' },
      { value: 'person@example.com' },
      { value: '   ' },
      { value: 'probably free text' },
    ]);

    expect(profile.columns.value!.shapes).toEqual({
      [PreferenceCsvValueShape.Numeric]: 2,
      [PreferenceCsvValueShape.IsoDate]: 2,
      [PreferenceCsvValueShape.EmailLike]: 1,
      [PreferenceCsvValueShape.Empty]: 1,
      [PreferenceCsvValueShape.Other]: 1,
    });
  });

  it('reads an impossible calendar date as other, not iso-date', () => {
    const profile = profilePreferenceCsvRows([{ value: '2026-13-45' }]);

    expect(profile.columns.value!.shapes).toEqual({
      [PreferenceCsvValueShape.Other]: 1,
    });
  });

  it('reads an at sign without a later dot as other', () => {
    const profile = profilePreferenceCsvRows([{ value: 'person@localhost' }]);

    expect(profile.columns.value!.shapes).toEqual({
      [PreferenceCsvValueShape.Other]: 1,
    });
  });

  it('keeps stable serialized values for every shape', () => {
    expect(Object.values(PreferenceCsvValueShape)).toEqual([
      'empty',
      'boolean-like',
      'numeric',
      'iso-date',
      'email-like',
      'other',
    ]);
  });

  it('profiles no rows to empty headers and zero count', () => {
    expect(profilePreferenceCsvRows([])).toEqual({ headers: [], rowCount: 0, columns: {} });
  });
});
