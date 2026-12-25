import { ConsentTrackerStatus } from '@transcend-io/privacy-types';
import type { GraphQLClient } from 'graphql-request';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  makeGraphQLRequest: vi.fn(),
}));

vi.mock('../../api/makeGraphQLRequest.js', () => ({
  makeGraphQLRequest: mocks.makeGraphQLRequest,
}));

vi.mock('../fetchConsentManagerId.js', () => ({
  fetchConsentManagerId: vi.fn().mockResolvedValue('bundle-1'),
}));

import { fetchAllCookies } from '../fetchAllCookies.js';
import { fetchAllDataFlows } from '../fetchAllDataFlows.js';

const client = {} as GraphQLClient;

describe('fetchAllDataFlows consentSiteHosts', () => {
  beforeEach(() => {
    mocks.makeGraphQLRequest.mockReset();
    mocks.makeGraphQLRequest.mockResolvedValue({ dataFlows: { nodes: [] } });
  });

  it('passes consentSiteHosts into filterBy', async () => {
    await fetchAllDataFlows(client, {
      filterBy: {
        status: ConsentTrackerStatus.NeedsReview,
        consentSiteHosts: ['app.example.com', 'localhost:5173'],
      },
    });
    const options = mocks.makeGraphQLRequest.mock.calls[0]![2];
    expect(options?.variables?.filterBy).toEqual({
      status: ConsentTrackerStatus.NeedsReview,
      consentSiteHosts: ['app.example.com', 'localhost:5173'],
      showZeroActivity: true,
    });
  });

  it('omits consentSiteHosts when not set or empty', async () => {
    await fetchAllDataFlows(client);
    await fetchAllDataFlows(client, { filterBy: { consentSiteHosts: [] } });
    for (const call of mocks.makeGraphQLRequest.mock.calls) {
      expect(call[2]?.variables?.filterBy).not.toHaveProperty('consentSiteHosts');
    }
  });
});

describe('fetchAllCookies consentSiteHosts', () => {
  beforeEach(() => {
    mocks.makeGraphQLRequest.mockReset();
    mocks.makeGraphQLRequest.mockResolvedValue({ cookies: { nodes: [] } });
  });

  it('passes consentSiteHosts into filterBy', async () => {
    await fetchAllCookies(client, {
      filterBy: {
        status: ConsentTrackerStatus.NeedsReview,
        consentSiteHosts: ['app.example.com'],
      },
    });
    const options = mocks.makeGraphQLRequest.mock.calls[0]![2];
    expect(options?.variables?.filterBy).toEqual({
      status: ConsentTrackerStatus.NeedsReview,
      consentSiteHosts: ['app.example.com'],
    });
  });

  it('omits consentSiteHosts when not set or empty', async () => {
    await fetchAllCookies(client);
    await fetchAllCookies(client, { filterBy: { consentSiteHosts: [] } });
    for (const call of mocks.makeGraphQLRequest.mock.calls) {
      expect(call[2]?.variables?.filterBy).not.toHaveProperty('consentSiteHosts');
    }
  });
});
