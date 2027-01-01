import { describe, expect, it } from 'vitest';

import { withTranscendConsent } from '../browser.js';
import { buildSegmentConsentContext } from '../mapPurposesToCategories.js';

const NOW = Date.parse('2026-12-17T12:00:00.000Z');

describe('buildSegmentConsentContext', () => {
  it('passes cookie purposes through as Segment categories', () => {
    const context = buildSegmentConsentContext({
      purposes: {
        Essential: true,
        Analytics: true,
        Advertising: false,
        Functional: true,
        SaleOfInfo: false,
        CustomPurpose: true,
      },
      confirmed: true,
    });
    expect(context.consent.categoryPreferences).toEqual({
      Essential: true,
      Functional: true,
      Analytics: true,
      Advertising: false,
      SaleOfInfo: false,
      CustomPurpose: true,
    });
  });

  it('emits nothing when consent and defaults are both missing', () => {
    const context = buildSegmentConsentContext(undefined);
    expect(context.consent.categoryPreferences).toEqual({});
  });

  it('resolves Auto from defaults and fails closed without them', () => {
    const consent = {
      purposes: { Analytics: 'Auto' as const, Advertising: true },
      confirmed: true,
    };
    expect(
      buildSegmentConsentContext(consent, {
        defaults: { Analytics: true, Advertising: false },
      }).consent.categoryPreferences,
    ).toEqual({ Analytics: true, Advertising: true });
    expect(buildSegmentConsentContext(consent).consent.categoryPreferences).toEqual({
      Analytics: false,
      Advertising: true,
    });
  });

  it('emits defaults when the cookie is missing', () => {
    const context = buildSegmentConsentContext(undefined, {
      defaults: { Analytics: true, Advertising: false },
    });
    expect(context.consent.categoryPreferences).toEqual({
      Analytics: true,
      Advertising: false,
    });
  });

  it('renames purposes when a mapping is passed', () => {
    const context = buildSegmentConsentContext(
      {
        purposes: { Advertising: true, Analytics: true },
        confirmed: true,
      },
      { mapping: { Advertising: 'Ads' } },
    );
    expect(context.consent.categoryPreferences).toEqual({ Ads: true });
  });

  it('treats a cookie older than maxAgeMs as unconfirmed', () => {
    const context = buildSegmentConsentContext(
      {
        purposes: { Analytics: true },
        confirmed: true,
        timestamp: '2026-12-17T11:00:00.000Z',
      },
      { defaults: { Analytics: false }, maxAgeMs: 60_000, now: NOW },
    );
    expect(context.consent.categoryPreferences).toEqual({ Analytics: false });
  });

  it('reports one decision per emitted category', () => {
    const decisions: Array<{ purpose: string; consented: boolean; reason: string }> = [];
    buildSegmentConsentContext(
      {
        purposes: { Analytics: true, Advertising: false },
        confirmed: true,
      },
      {
        onDecision: (decision) => {
          decisions.push(decision);
        },
      },
    );
    expect(decisions).toEqual([
      { purpose: 'Analytics', consented: true, reason: 'purpose-allowed' },
      { purpose: 'Advertising', consented: false, reason: 'purpose-denied' },
    ]);
  });
});

describe('withTranscendConsent', () => {
  it('stamps context.consent on track calls', () => {
    const calls: unknown[][] = [];
    const analytics = {
      ready: (callback: () => void) => {
        callback();
      },
      track: (...args: unknown[]) => {
        calls.push(args);
      },
      page: () => undefined,
      identify: () => undefined,
    };
    const airgap = {
      getConsent: () => ({
        purposes: {
          Essential: true,
          Analytics: true,
          Advertising: true,
          Functional: true,
          SaleOfInfo: false,
        },
        confirmed: true,
      }),
      addEventListener: () => undefined,
    };

    withTranscendConsent(analytics, { airgap, waitForConsent: false });
    analytics.track('Purchase', { value: 1 });

    expect(calls).toHaveLength(1);
    const options = calls[0]?.[2] as {
      context: { consent: { categoryPreferences: Record<string, boolean> } };
    };
    expect(options.context.consent.categoryPreferences.Advertising).toBe(true);
    expect(options.context.consent.categoryPreferences.SaleOfInfo).toBe(false);
  });

  it('passes defaults through to stamped events', () => {
    const calls: unknown[][] = [];
    const analytics = {
      ready: (callback: () => void) => {
        callback();
      },
      track: (...args: unknown[]) => {
        calls.push(args);
      },
      page: () => undefined,
      identify: () => undefined,
    };
    const airgap = {
      getConsent: () => ({
        purposes: { Analytics: 'Auto' as const },
        confirmed: true,
      }),
      addEventListener: () => undefined,
    };

    withTranscendConsent(analytics, {
      airgap,
      waitForConsent: false,
      defaults: { Analytics: true },
    });
    analytics.track('Purchase');

    const options = calls[0]?.[calls[0].length - 1] as {
      context: { consent: { categoryPreferences: Record<string, boolean> } };
    };
    expect(options.context.consent.categoryPreferences.Analytics).toBe(true);
  });
});
