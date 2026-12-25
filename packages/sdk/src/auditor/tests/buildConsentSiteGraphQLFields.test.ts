import { describe, expect, it } from 'vitest';

import {
  buildAuditorRunFields,
  decodeWebAuditorTestLocation,
} from '../buildAuditorGraphQLInput.js';

describe('consent site test GraphQL fields', () => {
  it('sends consentSiteChecks, emulatedLocation, and derived region', () => {
    const fields = buildAuditorRunFields({
      title: 'Site checks',
      url: 'https://example.com',
      'consent-site-checks': true,
      location: 'US-CA',
    });
    expect(fields.consentSiteChecks).toBe(true);
    expect(fields.region).toBe('California');
    expect(JSON.parse(fields.emulatedLocation!)).toMatchObject({
      country: 'US',
      countryRegion: 'CA',
    });
  });

  it('decodes stored IE location JSON', () => {
    expect(
      decodeWebAuditorTestLocation(
        JSON.stringify({ country: 'IE', locale: 'en-IE', timezoneId: 'Europe/Dublin' }),
      ),
    ).toBe('IE');
  });
});