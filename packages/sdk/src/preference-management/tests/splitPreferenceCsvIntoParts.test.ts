import { describe, it, expect } from 'vitest';

import { splitPreferenceCsvIntoParts } from '../splitPreferenceCsvIntoParts.js';

describe('splitPreferenceCsvIntoParts', () => {
  it('puts the header on every part and caps data rows per part', () => {
    const csv = 'email,marketing\na@x.com,true\nb@x.com,false\nc@x.com,true\n';

    const parts = splitPreferenceCsvIntoParts(csv, { rowsPerPart: 2 });

    expect(parts).toEqual([
      'email,marketing\na@x.com,true\nb@x.com,false\n',
      'email,marketing\nc@x.com,true\n',
    ]);
  });

  it('keeps quoted commas, newlines, and doubled quotes inside one row', () => {
    const csv =
      'email,note\n' +
      'a@x.com,"hello, world"\n' +
      'b@x.com,"line one\nline two"\n' +
      'c@x.com,"say ""hi"""\n';

    const parts = splitPreferenceCsvIntoParts(csv, { rowsPerPart: 2 });

    expect(parts).toEqual([
      'email,note\na@x.com,"hello, world"\nb@x.com,"line one\nline two"\n',
      'email,note\nc@x.com,"say ""hi"""\n',
    ]);
  });

  it('normalizes CRLF input to LF line endings', () => {
    const parts = splitPreferenceCsvIntoParts('email,marketing\r\na@x.com,true\r\n', {
      rowsPerPart: 10,
    });

    expect(parts).toEqual(['email,marketing\na@x.com,true\n']);
    expect(parts[0]).not.toContain('\r');
  });

  it('returns one header-only part for header-only input', () => {
    expect(splitPreferenceCsvIntoParts('email,marketing\n')).toEqual(['email,marketing\n']);
    expect(splitPreferenceCsvIntoParts('email,marketing')).toEqual(['email,marketing\n']);
  });

  it('returns no trailing empty part at an exact multiple of rowsPerPart', () => {
    const parts = splitPreferenceCsvIntoParts('h\n1\n2\n3\n4\n', { rowsPerPart: 2 });

    expect(parts).toEqual(['h\n1\n2\n', 'h\n3\n4\n']);
  });

  it('returns an empty list for empty input', () => {
    expect(splitPreferenceCsvIntoParts('')).toEqual([]);
  });

  it('throws a RangeError when rowsPerPart is zero or negative', () => {
    expect(() => splitPreferenceCsvIntoParts('h\n1\n', { rowsPerPart: 0 })).toThrow(RangeError);
    expect(() => splitPreferenceCsvIntoParts('h\n1\n', { rowsPerPart: -3 })).toThrow(RangeError);
  });

  it('keeps a final row with no trailing newline in the last part', () => {
    const parts = splitPreferenceCsvIntoParts('h\n1\n2', { rowsPerPart: 5 });

    expect(parts).toEqual(['h\n1\n2\n']);
  });
});
