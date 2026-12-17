import { ConsentTrackerStatus } from '@transcend-io/privacy-types';
import { expect, describe, it } from 'vitest';

import { mergePulledTranscendInput, type TranscendInput } from '../index.js';

describe('mergePulledTranscendInput', () => {
  it('adds newly discovered data flows and cookies without dropping repo-only rows', () => {
    const existing: TranscendInput = {
      'consent-manager': { domains: ['example.com'] },
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          trackingPurposes: ['Analytics'],
          owners: ['web@example.com'],
        },
        { type: 'HOST', value: 'repo-only.example.com', description: 'Not discovered yet' },
      ],
      cookies: [{ name: '_known', description: 'Repo description' }],
    };
    const pulled: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          trackingPurposes: ['Analytics', 'Marketing'],
          status: ConsentTrackerStatus.Live,
        },
        { type: 'HOST', value: 'new.example.com', trackingPurposes: ['Functional'] },
      ],
      cookies: [
        { name: '_known', description: 'Discovery description', status: ConsentTrackerStatus.Live },
      ],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    // Sections the pull did not touch survive untouched
    expect(merged['consent-manager']).toEqual({ domains: ['example.com'] });
    expect(merged['data-flows']).toEqual([
      // Pulled fields win, but repo curation (`owners`) is preserved
      {
        type: 'HOST',
        value: 'cdn.example.com',
        trackingPurposes: ['Analytics', 'Marketing'],
        status: ConsentTrackerStatus.Live,
        owners: ['web@example.com'],
      },
      { type: 'HOST', value: 'repo-only.example.com', description: 'Not discovered yet' },
      { type: 'HOST', value: 'new.example.com', trackingPurposes: ['Functional'] },
    ]);
    expect(merged.cookies).toEqual([
      { name: '_known', description: 'Discovery description', status: ConsentTrackerStatus.Live },
    ]);
  });

  it('never overwrites consent-site owners or teams from the pull', () => {
    const existing: TranscendInput = {
      'consent-sites': [
        {
          host: 'app.example.com',
          site: 'App',
          owners: ['web@example.com'],
          teams: ['Platform'],
        },
        { host: 'repo-only.example.com', owners: ['docs@example.com'] },
      ],
    };
    const pulled: TranscendInput = {
      'consent-sites': [
        { host: 'app.example.com', site: 'Pulled site name', owners: ['someone-else@example.com'] },
        { host: 'discovered.example.com', owners: ['discovery@example.com'] },
      ],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged['consent-sites']).toEqual([
      {
        host: 'app.example.com',
        site: 'App',
        owners: ['web@example.com'],
        teams: ['Platform'],
      },
      { host: 'repo-only.example.com', owners: ['docs@example.com'] },
      { host: 'discovered.example.com', owners: ['discovery@example.com'] },
    ]);
  });

  it('fills consent-site fields the repo row does not set from the pull', () => {
    const existing: TranscendInput = {
      'consent-sites': [{ host: 'app.example.com', owners: ['web@example.com'] }],
    };
    const pulled: TranscendInput = {
      'consent-sites': [
        { host: 'app.example.com', site: 'App', description: 'Customer dashboard' },
      ],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged['consent-sites']).toEqual([
      {
        host: 'app.example.com',
        owners: ['web@example.com'],
        site: 'App',
        description: 'Customer dashboard',
      },
    ]);
  });

  it('keeps repo-only sections when the pull only carries data flows and cookies', () => {
    const existing: TranscendInput = {
      purposes: [{ trackingType: 'functional', title: 'Functional', name: 'Functional' }],
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com' }],
    };
    const pulled: TranscendInput = {
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', status: ConsentTrackerStatus.Live }],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged.purposes).toEqual(existing.purposes);
    expect(merged['data-flows']).toEqual([
      { type: 'HOST', value: 'cdn.example.com', status: ConsentTrackerStatus.Live },
    ]);
  });

  it('deep-merges pulled object sections instead of replacing nested objects', () => {
    const existing: TranscendInput = {
      'consent-manager': {
        reportOnly: false,
        domains: ['example.com'],
        theme: { primaryColor: '#000000', fontColor: '#111111' },
      },
    };
    const pulled: TranscendInput = {
      'consent-manager': {
        domains: ['example.com', 'staging.example.com'],
        theme: { primaryColor: '#222222' },
      },
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    // The pull wins per leaf, but repo-only nested fields and sections survive
    expect(merged['consent-manager']).toEqual({
      reportOnly: false,
      domains: ['example.com', 'staging.example.com'],
      theme: { primaryColor: '#222222', fontColor: '#111111' },
    });
  });

  it('replaces unkeyed array sections with the pull instead of merging their rows', () => {
    const existing: TranscendInput = {
      templates: [{ title: 'Welcome', subject: 'Repo subject' }],
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com' }],
    };
    const pulled: TranscendInput = {
      templates: [{ title: 'Password reset' }],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged.templates).toEqual([{ title: 'Password reset' }]);
    expect(merged['data-flows']).toEqual(existing['data-flows']);
  });

  it('keeps repo rows when a pulled keyed section is empty', () => {
    const existing: TranscendInput = {
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', owners: ['web@example.com'] }],
      cookies: [{ name: '_known', description: 'Repo description' }],
    };
    const pulled: TranscendInput = {
      'data-flows': [],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged['data-flows']).toEqual(existing['data-flows']);
    expect(merged.cookies).toEqual(existing.cookies);
  });

  it('clears an unkeyed section when the pull returns an empty list for it', () => {
    const existing: TranscendInput = {
      templates: [{ title: 'Welcome' }],
    };
    const pulled: TranscendInput = {
      templates: [],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged.templates).toEqual([]);
  });

  it('preserves repo owners, teams, and attributes on data flows and cookies', () => {
    const existing: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          owners: ['web@example.com'],
          teams: ['Platform'],
          attributes: [{ key: 'tier', values: ['repo'] }],
        },
      ],
      cookies: [
        {
          name: '_id',
          owners: ['web@example.com'],
          teams: ['Platform'],
          attributes: [{ key: 'tier', values: ['repo'] }],
        },
      ],
    };
    const pulled: TranscendInput = {
      'data-flows': [
        {
          type: 'HOST',
          value: 'cdn.example.com',
          status: ConsentTrackerStatus.Live,
          owners: ['other@example.com'],
          teams: ['Other team'],
          attributes: [{ key: 'tier', values: ['pulled'] }],
        },
      ],
      cookies: [
        {
          name: '_id',
          description: 'Discovery description',
          owners: [],
          teams: ['Other team'],
          attributes: [{ key: 'tier', values: ['pulled'] }],
        },
      ],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    // Pulled classification fields land; repo curation (owners, teams, attributes) stays,
    // and an empty pulled owners list does not erase the repo value
    expect(merged['data-flows']).toEqual([
      {
        type: 'HOST',
        value: 'cdn.example.com',
        status: ConsentTrackerStatus.Live,
        owners: ['web@example.com'],
        teams: ['Platform'],
        attributes: [{ key: 'tier', values: ['repo'] }],
      },
    ]);
    expect(merged.cookies).toEqual([
      {
        name: '_id',
        description: 'Discovery description',
        owners: ['web@example.com'],
        teams: ['Platform'],
        attributes: [{ key: 'tier', values: ['repo'] }],
      },
    ]);
  });

  it('fills empty repo owners and teams from the pull instead of treating them as set', () => {
    const existing: TranscendInput = {
      'consent-sites': [{ host: 'app.example.com', owners: [], teams: [] }],
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', owners: [] }],
    };
    const pulled: TranscendInput = {
      'consent-sites': [
        { host: 'app.example.com', owners: ['web@example.com'], teams: ['Platform'] },
      ],
      'data-flows': [{ type: 'HOST', value: 'cdn.example.com', owners: ['web@example.com'] }],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged['consent-sites']).toEqual([
      { host: 'app.example.com', owners: ['web@example.com'], teams: ['Platform'] },
    ]);
    expect(merged['data-flows']).toEqual([
      { type: 'HOST', value: 'cdn.example.com', owners: ['web@example.com'] },
    ]);
  });

  it('matches pulled consent sites by trimmed, case-insensitive host', () => {
    const existing: TranscendInput = {
      'consent-sites': [{ host: 'App.Example.com', owners: ['web@example.com'] }],
    };
    const pulled: TranscendInput = {
      'consent-sites': [
        {
          host: '  app.example.com  ',
          site: 'app.example.com',
          owners: ['other@example.com'],
        },
      ],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged['consent-sites']).toEqual([
      { host: 'App.Example.com', owners: ['web@example.com'], site: 'app.example.com' },
    ]);
  });

  it('merges pulled purposes by trackingType so a rename updates instead of duplicating', () => {
    const existing: TranscendInput = {
      purposes: [{ trackingType: 'functional', title: 'Functional', name: 'Functional' }],
    };
    const pulled: TranscendInput = {
      purposes: [
        {
          trackingType: 'functional',
          title: 'Functional',
          name: 'Essentials',
          description: 'Renamed in the pull',
        },
      ],
    };

    const merged = mergePulledTranscendInput(existing, pulled);

    expect(merged.purposes).toEqual([
      {
        trackingType: 'functional',
        title: 'Functional',
        name: 'Essentials',
        description: 'Renamed in the pull',
      },
    ]);
  });
});
