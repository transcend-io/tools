import * as either from 'fp-ts/lib/Either.js';
import { describe, expect, it } from 'vitest';

import {
  ProgressiveConsentPlacement,
  ProgressiveConsentTriggerType,
  UIConfiguration,
} from './consentUiConfiguration.js';

const sharedTopLevel = {
  locales: ['en'],
  transcendUrl: 'https://www.transcend.io',
  defaultLocale: 'en',
};

describe('UIConfiguration progressive', () => {
  it('decodes a progressive consent configuration', () => {
    const result = UIConfiguration.decode({
      ...sharedTopLevel,
      progressiveConfig: {
        purposes: ['Advertising'],
        placement: ProgressiveConsentPlacement.Floating,
        snoozeDays: 7,
        triggers: [
          {
            type: ProgressiveConsentTriggerType.UrlMatch,
            pattern: '/pricing',
          },
          {
            type: ProgressiveConsentTriggerType.Click,
            selector: '[data-share-location]',
          },
        ],
      },
    });

    expect(either.isRight(result)).toBe(true);
    if (either.isRight(result)) {
      expect('progressiveConfig' in result.right).toBe(true);
      if ('progressiveConfig' in result.right) {
        expect(result.right.progressiveConfig.purposes).toEqual(['Advertising']);
        expect(result.right.progressiveConfig.placement).toBe(ProgressiveConsentPlacement.Floating);
      }
    }
  });

  it('rejects progressive config without purposes', () => {
    const result = UIConfiguration.decode({
      ...sharedTopLevel,
      progressiveConfig: {
        placement: ProgressiveConsentPlacement.Inline,
        snoozeDays: 1,
      },
    });

    expect(either.isLeft(result)).toBe(true);
  });
});
