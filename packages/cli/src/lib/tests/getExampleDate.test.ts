import { describe, expect, test } from 'vitest';

import { getExampleDate } from '../docgen/getExampleDate.js';

describe('getExampleDate', () => {
  test('extends a January example date to January 1 last year in UTC', () => {
    const lastYear = new Date().getUTCFullYear() - 1;

    expect(getExampleDate('01/01/2023').toISOString()).toBe(`${lastYear}-01-01T00:00:00.000Z`);
  });

  test('keeps a January to March example range in order in UTC', () => {
    const start = getExampleDate('01/01/2023');
    const end = getExampleDate('03/01/2023');

    expect(start.getTime()).toBeLessThan(end.getTime());
  });

  test('parses ISO calendar dates as UTC calendar dates', () => {
    const lastYear = new Date().getUTCFullYear() - 1;

    expect(getExampleDate('2022-05-11').toISOString()).toBe(`${lastYear}-05-11T00:00:00.000Z`);
  });

  test('keeps the given year when the last year override is off', () => {
    expect(getExampleDate('01/01/2023', { overrideToLastYear: false }).toISOString()).toBe(
      '2023-01-01T00:00:00.000Z',
    );
  });
});
