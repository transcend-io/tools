import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { requestAuthContext } from '@transcend-io/mcp-server-base';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DOCS_TOKEN_ENV, LLMS_TXT_URL, resetDocsCachesForTests } from '../src/docsIndex.js';
import { createDocsFetchTool } from '../src/tools/docs_fetch.js';
import { createDocsListTool } from '../src/tools/docs_list.js';
const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const fixtureLlmsTxt = readFileSync(join(fixturesDir, 'llms.txt'), 'utf8');
const fixtureLlmsSearch = readFileSync(join(fixturesDir, 'llms-search.txt'), 'utf8');

const DASHBOARD_URL =
  'https://docs.transcend.io/docs/articles/consent-management/reference/metrics-reporting/consent-dashboard.md';
const TELEMETRY_URL =
  'https://docs.transcend.io/docs/articles/consent-management/reference/telemetry-and-data-flows/telemetry.md';
const REGIONAL_URL =
  'https://docs.transcend.io/docs/articles/use-case-guides/regional-experiences.md';

function mockDocsFetch(options: {
  /** llms.txt body */
  llmsTxt: string;
  /** Per-article markdown keyed by URL */
  bodies: Record<string, string>;
}): void {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input);
    if (url === LLMS_TXT_URL) {
      return new Response(options.llmsTxt, { status: 200 });
    }
    const body = options.bodies[url];
    if (body !== undefined) {
      return new Response(body, { status: 200 });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });
}

describe('docs_list', () => {
  afterEach(() => {
    resetDocsCachesForTests();
    vi.restoreAllMocks();
  });

  it('returns sections rather than every article when no filters are provided', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(fixtureLlmsTxt, { status: 200 }));

    const tool = createDocsListTool();
    const result = (await tool.handler({})) as {
      success: boolean;
      data: Array<{ section: string; articleCount: number }>;
      count: number;
      paginationNote: string;
    };

    expect(result.success).toBe(true);
    expect(result.data).toEqual([
      { section: 'General', articleCount: 2 },
      { section: 'Use Case Guides', articleCount: 1 },
    ]);
    expect(result.paginationNote).toContain('section');
    expect(result.paginationNote).toContain('3 articles');
  });

  it('lists the articles in a section', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(fixtureLlmsTxt, { status: 200 }));

    const tool = createDocsListTool();
    const result = (await tool.handler({ section: 'General' })) as {
      data: Array<{ title: string; section: string; url: string }>;
      count: number;
      totalCount: number;
      paginationNote?: string;
    };

    expect(result.count).toBe(2);
    expect(result.totalCount).toBe(2);
    expect(result.data.map((entry) => entry.title)).toEqual([
      'DSR Automation',
      'Consent Management',
    ]);
    // Nothing was withheld, so there is no note to explain.
    expect(result.paginationNote).toBeUndefined();
  });

  it('names the valid sections when the section does not exist', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(fixtureLlmsTxt, { status: 200 }));

    const tool = createDocsListTool();
    await expect(tool.handler({ section: 'general' })).rejects.toThrow(
      "Unknown section 'general'. Valid sections: General, Use Case Guides.",
    );
    // An inherited Object property is not a section.
    await expect(tool.handler({ section: 'constructor' })).rejects.toThrow(/Unknown section/);
  });

  it('filters by section and query', async () => {
    mockDocsFetch({
      llmsTxt: fixtureLlmsTxt,
      bodies: {
        'https://docs.transcend.io/docs/articles/dsr-automation.md':
          '# DSR Automation\n\nRequests.',
        'https://docs.transcend.io/docs/articles/consent-management.md':
          '# Consent Management\n\nConsent banner configuration.',
        'https://docs.transcend.io/docs/articles/use-case-guides/regional-experiences.md':
          '# Regional Experiences\n\nGeo targeting.',
      },
    });

    const tool = createDocsListTool();
    const result = (await tool.handler({ section: 'General', query: 'consent' })) as {
      success: boolean;
      data: Array<{ title: string }>;
      count: number;
    };

    expect(result.count).toBe(1);
    expect(result.data[0]?.title).toBe('Consent Management');
  });

  it('refuses a blank query rather than quietly browsing instead', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(fixtureLlmsTxt, { status: 200 }));

    const tool = createDocsListTool();
    await expect(tool.handler({ query: '   ' })).rejects.toThrow(/query was empty/);
    await expect(tool.handler({ query: '' })).rejects.toThrow(/omit query/);
  });

  it('caps a large section and says what was withheld', async () => {
    const titles = Array.from({ length: 60 }, (_, index) => `Guide ${index + 1}`);
    const llmsTxt = [
      '# Transcend',
      '',
      '## Use Case Guides',
      ...titles.map(
        (title, index) =>
          `- [${title}](https://docs.transcend.io/docs/articles/guide-${index + 1}.md)`,
      ),
    ].join('\n');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(llmsTxt, { status: 200 }));

    const tool = createDocsListTool();
    const result = (await tool.handler({ section: 'Use Case Guides' })) as {
      count: number;
      totalCount: number;
      paginationNote: string;
    };

    expect(result.count).toBe(50);
    expect(result.totalCount).toBe(60);
    expect(result.paginationNote).toBe(
      "Showing 50 of 60 articles in 'Use Case Guides'. There is no paging: add query to " +
        'search within this section.',
    );
  });

  it('tells the caller how to narrow when search matches exceed the page', async () => {
    const urls = Array.from(
      { length: 25 },
      (_, index) => `https://docs.transcend.io/docs/articles/consent-${index + 1}.md`,
    );
    mockDocsFetch({
      llmsTxt: [
        '# Transcend',
        '',
        '## General',
        ...urls.map((url, index) => `- [Consent Topic ${index + 1}](${url})`),
      ].join('\n'),
      bodies: Object.fromEntries(urls.map((url) => [url, '# Consent\n\nConsent banner setup.'])),
    });

    const tool = createDocsListTool();
    const result = (await tool.handler({ query: 'consent' })) as {
      count: number;
      totalCount: number;
      paginationNote: string;
    };

    expect(result.count).toBe(20);
    expect(result.totalCount).toBe(25);
    expect(result.paginationNote).toBe(
      'Showing the 20 highest-ranked of 25 matches. There is no paging: use more ' +
        'distinctive terms to narrow the search.',
    );
  });

  it('ranks body matches for session when the title does not contain the term', async () => {
    mockDocsFetch({
      llmsTxt: fixtureLlmsSearch,
      bodies: {
        [DASHBOARD_URL]:
          '**Sessions**: a unique sessionStorage context. In most browsers, each tab gets a unique sessionStorage context.',
        [TELEMETRY_URL]:
          'A "session" is defined as a unique sessionStorage context. Telemetry includes cumulative unique sessionStorage contexts.',
        [REGIONAL_URL]: 'Configure regional consent experiences and banner copy.',
      },
    });

    const tool = createDocsListTool();
    const result = (await tool.handler({ query: 'session' })) as {
      success: boolean;
      data: Array<{ title: string; snippet: string }>;
      count: number;
    };

    expect(result.success).toBe(true);
    expect(result.count).toBeGreaterThanOrEqual(2);
    const titles = result.data.map((hit) => hit.title);
    expect(titles).toContain('Consent Dashboard');
    expect(titles).toContain('Transcend-Stored Telemetry Data');
    expect(titles.slice(0, 2)).toEqual(
      expect.arrayContaining(['Consent Dashboard', 'Transcend-Stored Telemetry Data']),
    );
    const dashboard = result.data.find((hit) => hit.title === 'Consent Dashboard');
    expect(dashboard?.snippet.toLowerCase()).toContain('sessionstorage');
  });
});

describe('docs_fetch', () => {
  afterEach(() => {
    resetDocsCachesForTests();
    vi.restoreAllMocks();
  });

  it('returns markdown with a Source footer for valid docs URLs', async () => {
    const url = 'https://docs.transcend.io/docs/articles/dsr-automation.md';
    const body = '# DSR Automation\n\nContent here.';
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const requestUrl = String(input);
      if (requestUrl === LLMS_TXT_URL) {
        return new Response(fixtureLlmsTxt, { status: 200 });
      }
      if (requestUrl === url) {
        return new Response(body, { status: 200 });
      }
      throw new Error(`Unexpected fetch: ${requestUrl}`);
    });

    const tool = createDocsFetchTool();
    const result = (await tool.handler({ url })) as {
      success: boolean;
      data: { url: string; markdown: string };
    };

    expect(result.success).toBe(true);
    expect(result.data.url).toBe(url);
    expect(result.data.markdown).toContain(body);
    expect(result.data.markdown).toContain(`Source: ${url}`);
    expect(fetchMock).toHaveBeenCalled();
  });

  it('rejects URLs outside docs.transcend.io', async () => {
    const tool = createDocsFetchTool();
    await expect(tool.handler({ url: 'https://evil.example.com/docs.md' })).rejects.toThrow(
      /docs\.transcend\.io/,
    );
  });
});

describe('gated docs', () => {
  const GATED_URL = 'https://docs.transcend.io/docs/articles/dsr-automation.md';
  const PUBLIC_URL = 'https://docs.transcend.io/docs/articles/consent-management.md';
  const gatedLlms = [
    '- General',
    `  - [DSR Automation](${GATED_URL}): Automate requests {access: signedIn}`,
    `  - [Consent Management](${PUBLIC_URL}): Overview {access: public}`,
  ].join('\n');

  afterEach(() => {
    resetDocsCachesForTests();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  /** Mock docs site: the gated page is a preview unless the request has a Bearer token. */
  function mockGatedSite(): void {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === LLMS_TXT_URL) {
        return new Response(gatedLlms, { status: 200 });
      }
      const signedIn = Boolean((init?.headers as Record<string, string>).Authorization);
      if (url === GATED_URL) {
        return signedIn
          ? new Response('# DSR Automation\n\nSecret steps.', {
              status: 200,
              headers: { 'X-Docs-Access': 'signedIn' },
            })
          : new Response('Automate requests.', {
              status: 200,
              headers: { 'X-Docs-Access': 'signedIn', 'X-Docs-Preview': 'true' },
            });
      }
      return new Response('# Consent\n\nPublic overview.', {
        status: 200,
        headers: { 'X-Docs-Access': 'public' },
      });
    });
  }

  it('adds access to docs_list section rows', async () => {
    mockGatedSite();
    const result = (await createDocsListTool().handler({ section: 'General' })) as {
      data: Array<{ title: string; access: string }>;
    };
    expect(result.data.map(({ title, access }) => [title, access])).toEqual([
      ['DSR Automation', 'signedIn'],
      ['Consent Management', 'public'],
    ]);
  });

  it('adds access to docs_list search hits', async () => {
    mockGatedSite();
    const result = (await createDocsListTool().handler({ query: 'overview' })) as {
      data: Array<{ title: string; access: string }>;
    };
    expect(result.data.map(({ title, access }) => [title, access])).toContainEqual([
      'Consent Management',
      'public',
    ]);
  });

  it('explains how to sign in when docs_fetch returns a preview', async () => {
    vi.stubEnv(DOCS_TOKEN_ENV, '');
    mockGatedSite();
    const result = (await createDocsFetchTool().handler({ url: GATED_URL })) as {
      data: { access: string; preview: boolean; markdown: string };
    };
    expect(result.data.preview).toBe(true);
    expect(result.data.access).toBe('signedIn');
    expect(result.data.markdown).toContain('Preview only');
    expect(result.data.markdown).toContain(DOCS_TOKEN_ENV);
    expect(result.data.markdown).toContain('Automate requests.');
    expect(result.data.markdown).not.toContain('Secret steps');
  });

  it('returns the full article with no preview notice when signed in', async () => {
    vi.stubEnv(DOCS_TOKEN_ENV, 'docs-token');
    mockGatedSite();
    const result = (await createDocsFetchTool().handler({ url: GATED_URL })) as {
      data: { preview?: boolean; markdown: string };
    };
    expect(result.data.preview).toBeUndefined();
    expect(result.data.markdown).toContain('Secret steps.');
    expect(result.data.markdown).not.toContain('Preview only');
  });

  it('does not show a signed-in caller a public preview as full content, or the reverse', async () => {
    vi.stubEnv(DOCS_TOKEN_ENV, '');
    mockGatedSite();
    const signedIn = await requestAuthContext.run({ type: 'apiKey', apiKey: 'k' }, () =>
      createDocsFetchTool().handler({ url: GATED_URL }),
    );
    const signedOut = await createDocsFetchTool().handler({ url: GATED_URL });
    expect(JSON.stringify(signedIn)).toContain('Secret steps.');
    expect(JSON.stringify(signedOut)).not.toContain('Secret steps.');
  });

  it('keeps gated article text out of the public search index', async () => {
    vi.stubEnv(DOCS_TOKEN_ENV, '');
    mockGatedSite();
    const search = (handler: () => Promise<unknown>) =>
      handler() as Promise<{ data: Array<{ title: string }> }>;
    const signedIn = await search(() =>
      requestAuthContext.run({ type: 'apiKey', apiKey: 'k' }, () =>
        createDocsListTool().handler({ query: 'secret' }),
      ),
    );
    const signedOut = await search(() => createDocsListTool().handler({ query: 'secret' }));
    expect(signedIn.data.map((row) => row.title)).toContain('DSR Automation');
    expect(signedOut.data).toEqual([]);
  });
});
