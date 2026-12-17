import { describe, expect, it } from 'vitest';

import { isConsented } from '../isConsented.js';
import type { ConsentDecision } from '../types.js';

const NOW = Date.parse('2026-12-17T12:00:00.000Z');

describe('isConsented', () => {
  it('honors confirmed true and false purposes', () => {
    const consent = {
      purposes: { Analytics: true, Advertising: false },
      confirmed: true,
      timestamp: '2026-12-17T11:59:00.000Z',
    };
    expect(isConsented(consent, ['Analytics'], { defaults: { Analytics: false } })).toBe(true);
    expect(isConsented(consent, ['Advertising'], { defaults: { Advertising: true } })).toBe(false);
  });

  it('falls back to defaults for Auto and missing purposes', () => {
    const consent = {
      purposes: { Analytics: 'Auto' as const },
      confirmed: true,
      timestamp: '2026-12-17T11:59:00.000Z',
    };
    expect(isConsented(consent, ['Analytics'], { defaults: { Analytics: true } })).toBe(true);
    expect(
      isConsented(consent, ['Analytics', 'Functional'], {
        defaults: { Analytics: true, Functional: true },
      }),
    ).toBe(true);
    expect(isConsented(consent, ['Analytics'], { defaults: { Analytics: false } })).toBe(false);
  });

  it('falls back to defaults when consent is missing or unconfirmed', () => {
    expect(isConsented(undefined, ['Analytics'], { defaults: { Analytics: true } })).toBe(true);
    expect(
      isConsented({ purposes: { Analytics: true }, confirmed: false }, ['Analytics'], {
        defaults: { Analytics: false },
      }),
    ).toBe(false);
  });

  it('treats a cookie older than maxAgeMs as unconfirmed', () => {
    const consent = {
      purposes: { Analytics: true },
      confirmed: true,
      timestamp: '2026-12-17T11:00:00.000Z',
    };
    expect(
      isConsented(consent, ['Analytics'], {
        defaults: { Analytics: false },
        maxAgeMs: 60_000,
        now: NOW,
      }),
    ).toBe(false);
    expect(
      isConsented(consent, ['Analytics'], {
        defaults: { Analytics: false },
        maxAgeMs: 3_600_000,
        now: NOW,
      }),
    ).toBe(true);
  });

  it('treats a missing timestamp as expired when maxAgeMs is set', () => {
    expect(
      isConsented({ purposes: { Analytics: true }, confirmed: true }, ['Analytics'], {
        defaults: { Analytics: false },
        maxAgeMs: 60_000,
        now: NOW,
      }),
    ).toBe(false);
  });

  it('reports one decision per purpose with its reason', () => {
    const decisions: ConsentDecision[] = [];
    const consent = {
      purposes: { Analytics: true, Advertising: 'Auto' as const },
      confirmed: true,
      timestamp: '2026-12-17T11:59:00.000Z',
    };
    const result = isConsented(consent, ['Analytics', 'Advertising'], {
      defaults: { Analytics: false, Advertising: true },
      onDecision: (decision) => {
        decisions.push(decision);
      },
    });
    expect(result).toBe(true);
    expect(decisions).toEqual([
      { purpose: 'Analytics', consented: true, reason: 'purpose-allowed' },
      { purpose: 'Advertising', consented: true, reason: 'default-allowed' },
    ]);
  });

  it('reports expired decisions against defaults', () => {
    const decisions: ConsentDecision[] = [];
    isConsented(
      {
        purposes: { Analytics: true },
        confirmed: true,
        timestamp: '2026-12-17T11:00:00.000Z',
      },
      ['Analytics'],
      {
        defaults: { Analytics: false },
        maxAgeMs: 60_000,
        now: NOW,
        onDecision: (decision) => {
          decisions.push(decision);
        },
      },
    );
    expect(decisions).toEqual([
      { purpose: 'Analytics', consented: false, reason: 'expired-default-denied' },
    ]);
  });
});
