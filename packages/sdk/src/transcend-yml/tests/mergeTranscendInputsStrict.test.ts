import { ConsentTrackerStatus } from '@transcend-io/privacy-types';
import { expect, describe, it } from 'vitest';

import {
  mergeTranscendInputsStrict,
  PreviewResourceKind,
  RESOURCE_DEFINITIONS,
  rowKeyForSection,
  type TranscendInput,
} from '../index.js';

describe('mergeTranscendInputsStrict', () => {
  it('unions disjoint data flows and cookies across files', () => {
    const shared: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          trackingPurposes: ['Analytics'],
          status: ConsentTrackerStatus.Live,
        },
      ],
      cookies: [{ name: '_shared', trackingPurposes: ['Functional'] }],
    };
    const siteGroup: TranscendInput = {
      'data-flows': [
        { type: 'HOST', value: 'tags.vendor.example', trackingPurposes: ['Marketing'] },
      ],
      cookies: [{ name: '_site', description: 'Site group cookie' }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([shared, siteGroup]);

    expect(conflicts).toEqual([]);
    expect(merged['data-flows']).toEqual([
      {
        type: 'HOST',
        value: 'cdn.example.com',
        trackingPurposes: ['Analytics'],
        status: ConsentTrackerStatus.Live,
      },
      { type: 'HOST', value: 'tags.vendor.example', trackingPurposes: ['Marketing'] },
    ]);
    expect(merged.cookies).toEqual([
      { name: '_shared', trackingPurposes: ['Functional'] },
      { name: '_site', description: 'Site group cookie' },
    ]);
  });

  it('fills a field that only one file sets on the same row', () => {
    const shared: TranscendInput = {
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics'] }],
    };
    const siteGroup: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          description: 'Tagging host for the site group',
          owners: ['web@example.com'],
        },
      ],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([shared, siteGroup]);

    expect(conflicts).toEqual([]);
    expect(merged['data-flows']).toEqual([
      {
        type: 'HOST',
        value: 'cdn.example.com',
        trackingPurposes: ['Analytics'],
        description: 'Tagging host for the site group',
        owners: ['web@example.com'],
      },
    ]);
  });

  it('reports a conflict when two files give one data flow different tracking purposes', () => {
    const first: TranscendInput = {
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics'] }],
    };
    const second: TranscendInput = {
      'data-flows': [
        { type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics', 'Marketing'] },
      ],
    };

    const { conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([
      {
        section: 'data-flows',
        key: 'cdn.example.com::HOST',
        fields: ['trackingPurposes'],
        firstInputIndex: 0,
        secondInputIndex: 1,
      },
    ]);
  });

  it('reports a conflict when two files give one cookie different tracking purposes', () => {
    const first: TranscendInput = { cookies: [{ name: '_id', trackingPurposes: ['Functional'] }] };
    const second: TranscendInput = { cookies: [{ name: '_id', trackingPurposes: ['Marketing'] }] };

    const { conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([
      {
        section: 'cookies',
        key: '_id::exact',
        fields: ['trackingPurposes'],
        firstInputIndex: 0,
        secondInputIndex: 1,
      },
    ]);
  });

  it('does not conflict when tracking purposes differ only in order', () => {
    const first: TranscendInput = {
      'data-flows': [
        { type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics', 'Marketing'] },
      ],
    };
    const second: TranscendInput = {
      'data-flows': [
        { type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Marketing', 'Analytics'] },
      ],
    };

    const { conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
  });

  it('unions consent-manager domains instead of conflicting on them', () => {
    const shared: TranscendInput = {
      'consent-manager': { reportOnly: false, domains: ['example.com'] },
    };
    const staging: TranscendInput = {
      'consent-manager': { domains: ['staging.example.com', 'example.com'] },
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([shared, staging]);

    expect(conflicts).toEqual([]);
    expect(merged['consent-manager']?.domains).toEqual(['example.com', 'staging.example.com']);
  });

  it('reports a conflict when two files set different scalar consent-manager fields', () => {
    const first: TranscendInput = {
      'consent-manager': { webhookUrl: 'https://one.example.com/hook' },
    };
    const second: TranscendInput = {
      'consent-manager': { webhookUrl: 'https://two.example.com/hook' },
    };

    const { conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([
      {
        section: 'consent-manager',
        key: 'consent-manager',
        fields: ['consent-manager.webhookUrl'],
        firstInputIndex: 0,
        secondInputIndex: 1,
      },
    ]);
  });

  it('keeps identical rows once when both files carry the same row', () => {
    const row: TranscendInput = {
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics'] }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([row, row]);

    expect(conflicts).toEqual([]);
    expect(merged['data-flows']).toHaveLength(1);
  });

  it('keeps literal and regex cookies with the same name as separate rows', () => {
    const first: TranscendInput = {
      cookies: [{ name: '_id', trackingPurposes: ['Functional'] }],
    };
    const second: TranscendInput = {
      cookies: [{ name: '_id', isRegex: true, trackingPurposes: ['Functional'] }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged.cookies).toEqual([
      { name: '_id', trackingPurposes: ['Functional'] },
      { name: '_id', isRegex: true, trackingPurposes: ['Functional'] },
    ]);
  });

  it('keeps data flows that differ only by type as separate rows', () => {
    const first: TranscendInput = {
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics'] }],
    };
    const second: TranscendInput = {
      'data-flows': [{ type: 'PATH', value: 'cdn.example.com', trackingPurposes: ['Analytics'] }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged['data-flows']).toEqual([
      { type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics'] },
      { type: 'PATH', value: 'cdn.example.com', trackingPurposes: ['Analytics'] },
    ]);
  });

  it('merges consent sites whose hosts differ only in case without conflicting on host', () => {
    const first: TranscendInput = {
      'consent-sites': [{ host: 'App.Example.com', owners: ['web@example.com'] }],
    };
    const second: TranscendInput = {
      'consent-sites': [{ host: 'app.example.com', description: 'Customer dashboard' }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged['consent-sites']).toEqual([
      {
        host: 'App.Example.com',
        owners: ['web@example.com'],
        description: 'Customer dashboard',
      },
    ]);
  });

  it('merges consent sites whose hosts differ only in surrounding whitespace', () => {
    const first: TranscendInput = {
      'consent-sites': [{ host: 'app.example.com', owners: ['web@example.com'] }],
    };
    const second: TranscendInput = {
      'consent-sites': [{ host: '  app.example.com  ', description: 'Customer dashboard' }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged['consent-sites']).toEqual([
      {
        host: 'app.example.com',
        owners: ['web@example.com'],
        description: 'Customer dashboard',
      },
    ]);
  });

  it('keys purposes by trackingType, so a renamed purpose conflicts instead of duplicating', () => {
    const first: TranscendInput = {
      purposes: [{ trackingType: 'functional', title: 'Functional', name: 'Functional' }],
    };
    const second: TranscendInput = {
      purposes: [{ trackingType: 'functional', title: 'Functional', name: 'Essentials' }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(merged.purposes).toHaveLength(1);
    expect(conflicts).toEqual([
      {
        section: 'purposes',
        key: 'functional',
        fields: ['name'],
        firstInputIndex: 0,
        secondInputIndex: 1,
      },
    ]);
  });

  it('keeps purposes that share a name but differ in trackingType as separate rows', () => {
    const first: TranscendInput = {
      purposes: [{ trackingType: 'functional', title: 'Functional', name: 'Functional' }],
    };
    const second: TranscendInput = {
      purposes: [{ trackingType: 'essential', title: 'Essential', name: 'Functional' }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged.purposes).toHaveLength(2);
  });

  it('treats empty owners and teams arrays as unset instead of conflicting on them', () => {
    const first: TranscendInput = {
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', owners: [], teams: [] }],
      cookies: [{ name: '_id', owners: ['web@example.com'] }],
      'consent-sites': [{ host: 'app.example.com', owners: [] }],
    };
    const second: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          owners: ['web@example.com'],
          teams: ['Platform'],
        },
      ],
      cookies: [{ name: '_id', owners: [] }],
      'consent-sites': [{ host: 'app.example.com', owners: ['web@example.com'] }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged['data-flows']).toEqual([
      {
        type: 'HOST',
        value: 'cdn.example.com',
        owners: ['web@example.com'],
        teams: ['Platform'],
      },
    ]);
    // A later empty list never erases an earlier real value
    expect(merged.cookies).toEqual([{ name: '_id', owners: ['web@example.com'] }]);
    expect(merged['consent-sites']).toEqual([
      { host: 'app.example.com', owners: ['web@example.com'] },
    ]);
  });

  it('merges duplicate keys within a single input instead of keeping both rows', () => {
    const single: TranscendInput = {
      'data-flows': [
        { type: 'HOST', value: 'cdn.example.com', trackingPurposes: ['Analytics'] },
        { type: 'HOST', value: 'cdn.example.com', description: 'Tagging host' },
      ],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([single]);

    expect(conflicts).toEqual([]);
    expect(merged['data-flows']).toEqual([
      {
        type: 'HOST',
        value: 'cdn.example.com',
        trackingPurposes: ['Analytics'],
        description: 'Tagging host',
      },
    ]);
  });

  it('reports duplicate keys within a single input as a conflict against itself', () => {
    const single: TranscendInput = {
      cookies: [
        { name: '_id', trackingPurposes: ['Functional'] },
        { name: '_id', trackingPurposes: ['Marketing'] },
      ],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([single]);

    expect(merged.cookies).toHaveLength(1);
    expect(conflicts).toEqual([
      {
        section: 'cookies',
        key: '_id::exact',
        fields: ['trackingPurposes'],
        firstInputIndex: 0,
        secondInputIndex: 0,
      },
    ]);
  });

  it('merges remaining list sections by their push identity instead of duplicating rows', () => {
    const first: TranscendInput = {
      teams: [{ name: 'Platform', description: 'Platform team' }],
      identifiers: [{ name: 'email', type: 'email' }],
    };
    const second: TranscendInput = {
      teams: [{ name: 'Platform', description: 'Replatform team' }],
      identifiers: [{ name: 'email', type: 'email', regex: '^[^@]+@[^@]+$' }],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([
      {
        section: 'teams',
        key: 'Platform',
        fields: ['description'],
        firstInputIndex: 0,
        secondInputIndex: 1,
      },
    ]);
    expect(merged.teams).toHaveLength(1);
    expect(merged.identifiers).toEqual([{ name: 'email', type: 'email', regex: '^[^@]+@[^@]+$' }]);
  });

  it('folds deprecated enrichers into preflights before merging', () => {
    const first: TranscendInput = {
      enrichers: [{ title: 'Check email', 'output-identifiers': ['email'] }],
    };
    const second: TranscendInput = {
      preflights: [
        {
          title: 'Check email',
          'output-identifiers': ['email'],
          description: 'Validates the email identifier',
        },
      ],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged.enrichers).toBeUndefined();
    expect(merged.preflights).toEqual([
      {
        title: 'Check email',
        'output-identifiers': ['email'],
        description: 'Validates the email identifier',
      },
    ]);
  });

  it('dedupes same-identity rows for every list section in RESOURCE_DEFINITIONS', () => {
    // One sample row carrying every identity field any definition reads, so the sample
    // stays valid when a new list section (or identity field) is added. The per-section
    // identity assertion fails loudly if a future identity reads a field missing here.
    const identitySampleRow: Record<string, unknown> = {
      title: 'Example',
      name: 'example-name',
      slug: 'example-slug',
      id: 'example-id',
      type: 'HOST',
      value: 'cdn.example.com',
      category: 'example-category',
      purpose: 'example-purpose',
      host: 'app.example.com',
      trackingType: 'functional',
      key: 'example-key',
      resourceId: 'example-resource',
      plugin: 'example-plugin',
      'internal-name': 'example-internal',
      isRegex: false,
    };
    const listSections = Object.entries(RESOURCE_DEFINITIONS)
      .filter(([, definition]) => definition.kind === PreviewResourceKind.List)
      .map(([section]) => section);

    listSections.forEach((section) => {
      expect(rowKeyForSection(section)?.(identitySampleRow), section).toBeDefined();
      const first = { [section]: [{ ...identitySampleRow, description: 'First marker' }] };
      const second = { [section]: [{ ...identitySampleRow, notes: 'Second marker' }] };

      const { merged, conflicts } = mergeTranscendInputsStrict([
        first as unknown as TranscendInput,
        second as unknown as TranscendInput,
      ]);

      expect(conflicts, section).toEqual([]);
      const rows = (merged as Record<string, unknown>)[section] as Record<string, unknown>[];
      expect(rows, section).toHaveLength(1);
      expect(rows[0], section).toMatchObject({
        description: 'First marker',
        notes: 'Second marker',
      });
    });
  });

  it('merges consent-manager experiences by name instead of conflicting as a whole array', () => {
    const first: TranscendInput = {
      'consent-manager': {
        experiences: [{ name: 'Welcome', displayName: 'Welcome banner' }],
      },
    };
    const second: TranscendInput = {
      'consent-manager': {
        experiences: [{ name: 'Welcome', consentUiVariantSlug: 'welcome-variant' }],
      },
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged['consent-manager']?.experiences).toEqual([
      { name: 'Welcome', displayName: 'Welcome banner', consentUiVariantSlug: 'welcome-variant' },
    ]);
  });

  it('reports a differing nested experience field by its row identity', () => {
    const first: TranscendInput = {
      'consent-manager': { experiences: [{ name: 'Welcome', displayName: 'Welcome banner' }] },
    };
    const second: TranscendInput = {
      'consent-manager': {
        experiences: [{ name: 'Welcome', displayName: 'Welcome banner v2' }],
      },
    };

    const { conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([
      {
        section: 'consent-manager',
        key: 'consent-manager',
        fields: ['consent-manager.experiences[Welcome].displayName'],
        firstInputIndex: 0,
        secondInputIndex: 1,
      },
    ]);
  });

  it('merges privacy-center footer links by title', () => {
    const first: TranscendInput = {
      'privacy-center': { footerLinks: [{ title: 'Privacy', url: 'https://example.com/privacy' }] },
    };
    const second: TranscendInput = {
      'privacy-center': { footerLinks: [{ title: 'Privacy', iconOnly: true }] },
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged['privacy-center']?.footerLinks).toEqual([
      { title: 'Privacy', url: 'https://example.com/privacy', iconOnly: true },
    ]);
  });

  it('merges row attribute assignments by key instead of conflicting as a whole array', () => {
    const first: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          attributes: [{ key: 'tier', values: ['first-party'] }],
        },
      ],
    };
    const second: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          attributes: [{ key: 'region', values: ['eu'] }],
        },
      ],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged['data-flows']?.[0]?.attributes).toEqual([
      { key: 'tier', values: ['first-party'] },
      { key: 'region', values: ['eu'] },
    ]);
  });

  it('conflicts when the same attribute key carries different values in two files', () => {
    const first: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          attributes: [{ key: 'tier', values: ['first-party'] }],
        },
      ],
    };
    const second: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          attributes: [{ key: 'tier', values: ['third-party'] }],
        },
      ],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(merged['data-flows']).toHaveLength(1);
    expect(conflicts).toEqual([
      {
        section: 'data-flows',
        key: 'cdn.example.com::HOST',
        fields: ['attributes'],
        firstInputIndex: 0,
        secondInputIndex: 1,
      },
    ]);
  });

  it('merges data-silo datapoints by path and key', () => {
    const first: TranscendInput = {
      'data-silos': [
        {
          title: 'CRM',
          integrationName: 'salesforce',
          datapoints: [{ key: 'users', title: 'Users' }],
        },
      ],
    };
    const second: TranscendInput = {
      'data-silos': [
        {
          title: 'CRM',
          integrationName: 'salesforce',
          datapoints: [{ key: 'users', description: 'Customer records' }],
        },
      ],
    };

    const { merged, conflicts } = mergeTranscendInputsStrict([first, second]);

    expect(conflicts).toEqual([]);
    expect(merged['data-silos']?.[0]?.datapoints).toEqual([
      { key: 'users', title: 'Users', description: 'Customer records' },
    ]);
  });
});
