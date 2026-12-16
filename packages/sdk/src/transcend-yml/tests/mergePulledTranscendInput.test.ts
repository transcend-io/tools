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
});
