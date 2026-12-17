import { describe, expect, it } from 'vitest';

import { withTranscendConsent } from '../browser.js';
import { buildSegmentConsentContext } from '../mapPurposesToCategories.js';

describe('buildSegmentConsentContext', () => {
  it('maps purposes to category preferences', () => {
    const context = buildSegmentConsentContext({
      purposes: {
        Essential: true,
        Analytics: true,
        Advertising: false,
        Functional: true,
        SaleOfInfo: false,
      },
      confirmed: true,
    });
    expect(context.consent.categoryPreferences).toEqual({
      Essential: true,
      Functional: true,
      Analytics: true,
      Advertising: false,
      DataSharing: false,
    });
  });

  it('defaults all categories to false when consent is missing', () => {
    const context = buildSegmentConsentContext(undefined);
    expect(context.consent.categoryPreferences.Advertising).toBe(false);
    expect(context.consent.categoryPreferences.Analytics).toBe(false);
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
  });
});
