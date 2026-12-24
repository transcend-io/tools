import { isLeft, isRight } from 'fp-ts/Either';
import { describe, expect, it } from 'vitest';

import {
  BannerContext,
  BannerContextOverridesDropped,
  ConsentPreferencesBody,
  StoredBannerContext,
} from './index.js';

const bannerContextWebFixture: BannerContext = {
  version: 1,
  property: 'web',
  deploymentId: 'b90bbba4-cf11-40d4-9203-1f6424098694',
  experience: 'eu-gdpr',
  variant: 'default',
  theme: 'light',
  locale: 'en',
  layersSeen: ['banner', 'modal'],
  signals: ['GPC'],
  overrides: {
    forceTheme: 'light',
    uiVariables: { brandName: 'Acme' },
  },
};

const bannerContextMobileFixture: BannerContext = {
  version: 1,
  property: 'mobile',
  deploymentId: '676e2789-6da2-4641-8224-48be5ff029de',
  experience: 'us-cpra',
  variant: 'compact',
  theme: 'dark',
  locale: 'en-US',
  layersSeen: ['banner'],
  signals: [],
};

const bannerContextReactNativeUiFixture: BannerContext = {
  version: 1,
  property: 'react-native-ui',
  deploymentId: '9cdab947-7715-4789-8f28-b4ae2fdf9403',
  experience: 'us-cpra',
  variant: 'compact',
  theme: 'dark',
  locale: 'en-US',
  layersSeen: ['banner'],
  signals: [],
};

const decodeRight = (input: unknown): BannerContext => {
  const decoded = BannerContext.decode(input);
  if (isLeft(decoded)) throw new Error('Expected BannerContext to decode');
  return decoded.right;
};

describe('BannerContext', () => {
  it('decodes all fixtures', () => {
    expect(decodeRight(bannerContextWebFixture)).toEqual(bannerContextWebFixture);
    expect(decodeRight(bannerContextMobileFixture)).toEqual(bannerContextMobileFixture);
    expect(decodeRight(bannerContextReactNativeUiFixture)).toEqual(
      bannerContextReactNativeUiFixture,
    );
  });

  it('strips unknown top-level keys', () => {
    expect(decodeRight({ ...bannerContextWebFixture, futureField: 'x' })).toEqual(
      bannerContextWebFixture,
    );
  });

  it.each([
    ['property', { property: 'desktop' }],
    ['layersSeen', { layersSeen: ['banner', 'toast'] }],
    ['signals', { signals: ['GPC', 'USP'] }],
    ['version', { version: '1' }],
  ])('rejects an invalid %s', (_field, patch) => {
    expect(isLeft(BannerContext.decode({ ...bannerContextWebFixture, ...patch }))).toBe(true);
  });

  it.each(['version', 'property', 'deploymentId', 'experience', 'variant', 'theme', 'locale'])(
    'rejects a missing %s',
    (field) => {
      const input: Record<string, unknown> = { ...bannerContextWebFixture };
      delete input[field];
      expect(isLeft(BannerContext.decode(input))).toBe(true);
    },
  );

  it.each([0, 2, 1.5, -1])('decodes version %s', (version) => {
    expect(decodeRight({ ...bannerContextWebFixture, version }).version).toBe(version);
  });

  it('decodes the dropped marker as overrides', () => {
    const overrides = { dropped: true, bytes: 2048 };
    expect(decodeRight({ ...bannerContextWebFixture, overrides }).overrides).toEqual(overrides);
  });

  it.each([
    { truncated: true, bytes: 2048 },
    { truncated: true, bytes: 2048, forceTheme: 'dark' },
    { dropped: true, truncated: true, bytes: 2048 },
  ])('rejects truncated marker %o as overrides', (overrides) => {
    expect(isLeft(BannerContext.decode({ ...bannerContextWebFixture, overrides }))).toBe(true);
  });

  it.each([
    { dropped: false, bytes: 2048 },
    { dropped: true },
    { dropped: true, bytes: '2048' },
    { dropped: 'true', bytes: 2048 },
    { dropped: true, bytes: 2048, forceTheme: 'dark' },
    { dropped: true, bytes: 2048, uiVariables: { a: 'b' } },
  ])('rejects malformed dropped marker %o as overrides', (overrides) => {
    expect(isLeft(BannerContext.decode({ ...bannerContextWebFixture, overrides }))).toBe(true);
  });

  it('encodes the dropped marker unchanged', () => {
    const input = {
      ...bannerContextWebFixture,
      overrides: { dropped: true as const, bytes: 2048 },
    };
    expect(BannerContext.encode(input)).toEqual(input);
    expect(BannerContext.is(input)).toBe(true);
  });

  it('keeps all overrides keys', () => {
    const overrides = { forceTheme: 'dark', uiVariables: { a: 'b' }, unknownKey: 1 };
    expect(decodeRight({ ...bannerContextWebFixture, overrides }).overrides).toEqual(overrides);
  });

  it('rejects non-string uiVariables values', () => {
    const overrides = { uiVariables: { a: 1 } };
    expect(isLeft(BannerContext.decode({ ...bannerContextWebFixture, overrides }))).toBe(true);
  });

  it('decodes large overrides', () => {
    const uiVariables = Object.fromEntries(
      Array.from({ length: 5000 }, (_, i) => [`key${i}`, 'v'.repeat(100)]),
    );
    const decoded = decodeRight({ ...bannerContextWebFixture, overrides: { uiVariables } });
    expect(decoded.overrides).toEqual({ uiVariables });
  });

  it('returns non-ASCII experience unchanged', () => {
    const experience = 'Zustimmung für Österreich 日本語 🍪';
    expect(decodeRight({ ...bannerContextWebFixture, experience }).experience).toBe(experience);
  });
});

describe('BannerContextOverridesDropped', () => {
  it('decodes the dropped marker', () => {
    expect(isRight(BannerContextOverridesDropped.decode({ dropped: true, bytes: 1_100_000 }))).toBe(
      true,
    );
  });
});

describe('StoredBannerContext', () => {
  it('decodes all fixtures', () => {
    expect(StoredBannerContext.decode(bannerContextWebFixture)).toEqual({
      _tag: 'Right',
      right: bannerContextWebFixture,
    });
    expect(StoredBannerContext.decode(bannerContextMobileFixture)).toEqual({
      _tag: 'Right',
      right: bannerContextMobileFixture,
    });
    expect(StoredBannerContext.decode(bannerContextReactNativeUiFixture)).toEqual({
      _tag: 'Right',
      right: bannerContextReactNativeUiFixture,
    });
  });

  it('decodes the dropped marker as overrides', () => {
    const overrides = { dropped: true, bytes: 1_100_000 };
    expect(StoredBannerContext.decode({ ...bannerContextWebFixture, overrides })).toEqual({
      _tag: 'Right',
      right: { ...bannerContextWebFixture, overrides },
    });
  });

  it('keeps all overrides keys', () => {
    const overrides = { forceTheme: 'dark', unknownKey: 1 };
    const decoded = StoredBannerContext.decode({ ...bannerContextWebFixture, overrides });
    expect(isRight(decoded) && decoded.right.overrides).toEqual(overrides);
  });

  it('rejects the truncated marker as overrides', () => {
    const overrides = { truncated: true, bytes: 2048 };
    expect(isLeft(StoredBannerContext.decode({ ...bannerContextWebFixture, overrides }))).toBe(
      true,
    );
  });

  it('rejects dropped: false as overrides', () => {
    const overrides = { dropped: false, bytes: 2048 };
    expect(isLeft(StoredBannerContext.decode({ ...bannerContextWebFixture, overrides }))).toBe(
      true,
    );
  });
});

describe('ConsentPreferencesBody collection.bannerContext', () => {
  const body = {
    token: 'token',
    partition: 'partition',
    consent: {
      confirmed: true,
      timestamp: '2026-11-20T00:00:00.000Z',
      purposes: { Analytics: true },
    },
  };

  it.each([bannerContextWebFixture, 'not-an-object', null, 42, { version: 'bad' }])(
    'decodes bannerContext %o unchanged',
    (bannerContext) => {
      const decoded = ConsentPreferencesBody.decode({ ...body, collection: { bannerContext } });
      expect(isRight(decoded) && decoded.right.collection?.bannerContext).toEqual(bannerContext);
    },
  );

  it('decodes a body without collection', () => {
    expect(isRight(ConsentPreferencesBody.decode(body))).toBe(true);
  });

  it('rejects a collection that is not an object', () => {
    expect(isLeft(ConsentPreferencesBody.decode({ ...body, collection: 'banner' }))).toBe(true);
  });
});
