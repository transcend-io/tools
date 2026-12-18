import { isLeft, isRight } from 'fp-ts/Either';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { TrackingConsent } from './core.js';
import {
  type AirgapAPI,
  AirgapError,
  type AirgapErrorEventDetails,
  InitialViewState,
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

  it('types the error listener payload for AirgapError.Sync', () => {
    expect(AirgapError.Sync).toBe('sync');

    const listenForErrors = (airgap: AirgapAPI): void => {
      airgap.addEventListener('error', ({ detail }) => {
        expectTypeOf(detail).toEqualTypeOf<AirgapErrorEventDetails>();
        expectTypeOf(detail.type).toEqualTypeOf<typeof AirgapError.Sync>();
        expectTypeOf(detail.retriesExhausted).toEqualTypeOf<boolean>();
      });
    };

    expectTypeOf(listenForErrors).parameter(0).toEqualTypeOf<AirgapAPI>();
  });

  it('types getVisitorId as nullable', () => {
    expectTypeOf<AirgapAPI['getVisitorId']>().returns.toEqualTypeOf<string | null>();
  });
});
