import { ConsentTrackerStatus } from '@transcend-io/privacy-types';
import { expect, describe, it } from 'vitest';

import { mergeTranscendInputsStrict, type TranscendInput } from '../index.js';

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
        key: 'HOST:cdn.example.com',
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
        key: '_id:false',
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
});
