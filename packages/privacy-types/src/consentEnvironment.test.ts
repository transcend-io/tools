import { describe, expect, it } from 'vitest';

import { CONSENT_ENVIRONMENT_BUNDLE_PATH, ConsentEnvironment } from './consentEnvironment.js';

describe('ConsentEnvironment bundle paths', () => {
  it('maps every environment to a distinct CDN path segment', () => {
    const environments = Object.values(ConsentEnvironment);
    const paths = environments.map((environment) => CONSENT_ENVIRONMENT_BUNDLE_PATH[environment]);

    expect(paths).toHaveLength(environments.length);
    expect(new Set(paths).size).toBe(environments.length);
    expect(CONSENT_ENVIRONMENT_BUNDLE_PATH[ConsentEnvironment.Production]).toBe('cm');
    expect(CONSENT_ENVIRONMENT_BUNDLE_PATH[ConsentEnvironment.Test]).toBe('cm-test');
    expect(CONSENT_ENVIRONMENT_BUNDLE_PATH[ConsentEnvironment.Staging]).toBe('cm-staging');
  });
});
