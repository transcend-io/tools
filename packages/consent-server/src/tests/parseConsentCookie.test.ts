import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { isConsented } from '../isConsented.js';
import { parseConsentCookie } from '../parseConsentCookie.js';

const fixturesDir = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../fixtures/consent-cookies',
);

type FixtureEntry = {
  id: string;
  encoding: string;
  file: string;
  expected: Record<string, unknown> | null;
};

const manifest = JSON.parse(readFileSync(join(fixturesDir, 'manifest.json'), 'utf8')) as {
  fixtures: FixtureEntry[];
  cookieNames: { default: string; partitioned: string };
};

describe('parseConsentCookie', () => {
  for (const fixture of manifest.fixtures) {
    it(`parses ${fixture.id}`, () => {
      const value = readFileSync(join(fixturesDir, fixture.file), 'utf8');
      const parsed = parseConsentCookie(value);
      if (fixture.expected === null) {
        expect(parsed).toBeUndefined();
        return;
      }
      expect(parsed).toMatchObject(fixture.expected);
    });
  }

  it('reads from a Cookie header with the default name', () => {
    const raw = readFileSync(join(fixturesDir, 'confirmed-raw.value.txt'), 'utf8');
    const header = `session=abc; tcm=${raw}; other=1`;
    const parsed = parseConsentCookie(header);
    expect(parsed?.confirmed).toBe(true);
  });

  it('reads a partitioned cookie name', () => {
    const raw = readFileSync(join(fixturesDir, 'confirmed-raw.value.txt'), 'utf8');
    const header = `tcm-demo=${raw}`;
    const parsed = parseConsentCookie(header, { partition: 'demo' });
    expect(parsed?.confirmed).toBe(true);
  });
});

describe('isConsented', () => {
  const defaults = { Advertising: false, Analytics: false };

  it('fails closed when consent is missing', () => {
    expect(isConsented(undefined, ['Advertising'], { defaults })).toBe(false);
  });

  it('fails closed when consent is unconfirmed', () => {
    const consent = parseConsentCookie(
      readFileSync(join(fixturesDir, 'unconfirmed-raw.value.txt'), 'utf8'),
    );
    expect(isConsented(consent, ['Advertising'], { defaults })).toBe(false);
  });

  it('returns true when confirmed purposes allow', () => {
    const consent = parseConsentCookie(
      readFileSync(join(fixturesDir, 'confirmed-raw.value.txt'), 'utf8'),
    );
    expect(isConsented(consent, ['Analytics'], { defaults })).toBe(true);
    expect(isConsented(consent, ['Advertising'], { defaults })).toBe(false);
  });

  it('never returns true from defaults alone for denied purposes', () => {
    expect(
      isConsented(undefined, ['Advertising'], {
        defaults: { Advertising: false },
      }),
    ).toBe(false);
  });
});
