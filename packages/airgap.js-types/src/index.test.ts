import { isLeft, isRight } from 'fp-ts/Either';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { TrackingConsent } from './core.js';
import {
  type AirgapAPI,
  InitialViewState,
  type SyncErrorEventDetails,
  ViewState,
} from './index.js';

describe('@transcend-io/airgap.js-types', () => {
  it('exports consent UI view states', () => {
    expect(ViewState.Hidden).toBe('Hidden');
    expect(InitialViewState.Hidden).toBe('Hidden');
  });

  it('accepts TrackingConsent purpose values from DefaultConsentConfigValue', () => {
    const decoded = TrackingConsent.decode({
      Essential: true,
      Marketing: 'Auto',
      Analytics: false,
      Functional: 'on',
    });

    expect(isRight(decoded)).toBe(true);
  });

  it('rejects arbitrary string TrackingConsent purpose values', () => {
    const decoded = TrackingConsent.decode({
      Marketing: 'maybe',
    });

    expect(isLeft(decoded)).toBe(true);
  });

  it('types the consent-sync-error listener payload', () => {
    const listenForSyncErrors = (airgap: AirgapAPI): void => {
      airgap.addEventListener('consent-sync-error', ({ detail }) => {
        expectTypeOf(detail).toEqualTypeOf<SyncErrorEventDetails>();
        expectTypeOf(detail.retriesExhausted).toEqualTypeOf<boolean>();
      });
    };

    expectTypeOf(listenForSyncErrors).parameter(0).toEqualTypeOf<AirgapAPI>();
  });
});
