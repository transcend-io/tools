import type { CustomFunction } from '@transcend-io/custom-function-types';
import { describe, expect, it } from 'vitest';

import { createTranscendClient } from './createTranscendClient.js';

describe('createTranscendClient', () => {
  it('lists request files with pagination', async () => {
    /** Record of fetch calls */
    const calls: { path: string; init?: RequestInit }[] = [];
    const fetch = async (path: `/${string}`, init?: RequestInit): Promise<Response> => {
      calls.push({ path, init });
      if (path.startsWith('/v1/data-subject-request/req-1/download-keys')) {
        return new Response(
          JSON.stringify({
            nodes: [
              {
                id: 'file-1',
                downloadKey: 'key-1',
                fileName: 'a.json',
                mimetype: 'application/json',
                size: '42',
                error: null,
                dataPoint: null,
              },
            ],
            totalCount: 1,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response('not found', { status: 404 });
    };

    const client = createTranscendClient({ fetch, apiKey: 'test-key' });
    const files = await client.listRequestFiles({ requestId: 'req-1' });

    expect(files).toHaveLength(1);
    expect(files[0]?.size).toBe(42);
    expect(calls[0]?.init?.headers).toMatchObject({
      authorization: 'Bearer test-key',
    });
  });

  it('marks the data silo complete', async () => {
    let putSeen = false;
    const fetch = async (path: `/${string}`, init?: RequestInit): Promise<Response> => {
      if (path === '/v1/data-silo' && init?.method === 'PUT') {
        putSeen = true;
        return new Response('', { status: 200 });
      }
      return new Response('', { status: 404 });
    };

    const client = createTranscendClient({ fetch, apiKey: 'k' });
    await client.markDataSiloComplete();
    expect(putSeen).toBe(true);
  });

  it('returns the default theme when GraphQL fails', async () => {
    const fetch = async (): Promise<Response> => new Response('err', { status: 500 });

    const client = createTranscendClient({ fetch, apiKey: 'k' });
    const theme = await client.getPrivacyCenterTheme();
    expect(theme.colorMode).toBe('light');
    expect(theme.primary).toBe('#1d4ed8');
  });
});
