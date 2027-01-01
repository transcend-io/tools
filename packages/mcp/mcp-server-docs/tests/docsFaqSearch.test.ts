import { DocsFaqTopic, DocsProduct } from '@transcend-io/privacy-types';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  FAQ_INDEX_URL,
  defaultFaqIndexFetcher,
  getFaqIndex,
  parseFaqIndex,
  resetFaqIndexCacheForTests,
  searchFaqEntries,
  type FaqEntry,
  type FaqIndexFetcher,
} from '../src/docsFaq.js';
import { createDocsFaqSearchTool, DocsFaqSearchSchema } from '../src/tools/docs_faq_search.js';

function makeEntry(overrides: Partial<FaqEntry> & Pick<FaqEntry, 'id' | 'question'>): FaqEntry {
  return {
    variants: [],
    answer: 'A short answer.',
    url: `https://docs.transcend.io/faqs#${overrides.id}`,
    products: [],
    topic: null,
    links: [],
    corpusIds: [],
    ...overrides,
  };
}

const fixtureEntries: FaqEntry[] = [
  makeEntry({
    id: 'dsr-timeline',
    question: 'How long does a data subject request take?',
    variants: ['How fast do you fulfill a DSR?', 'DSR turnaround time'],
    answer: 'Most data subject requests complete within 30 days.',
    products: [DocsProduct.DsrAutomation],
    topic: null,
    links: ['https://docs.transcend.io/docs/dsr'],
  }),
  makeEntry({
    id: 'consent-banner',
    question: 'How do I set up a consent banner?',
    variants: ['Add a cookie banner to my site'],
    answer: 'Create a banner in Consent Manager and deploy the snippet.',
    products: [DocsProduct.ConsentManagement],
    topic: null,
  }),
  makeEntry({
    id: 'dsr-billing',
    question: 'What does DSR Automation cost?',
    variants: [],
    answer: 'Pricing depends on volume.',
    products: [DocsProduct.DsrAutomation],
    topic: null,
  }),
  makeEntry({
    id: 'security-baseline',
    question: 'What security certifications does Transcend hold?',
    variants: ['Which certifications do you have?'],
    answer: 'Transcend holds SOC 2 Type II and ISO 27701 certifications.',
    products: [],
    topic: DocsFaqTopic.Security,
  }),
];

function fixtureFetcher(entries: FaqEntry[]): FaqIndexFetcher {
  return vi.fn(async (url: string) => {
    expect(url).toBe(FAQ_INDEX_URL);
    return entries;
  });
}

describe('searchFaqEntries', () => {
  afterEach(() => {
    resetFaqIndexCacheForTests();
    vi.restoreAllMocks();
  });

  it('finds the DSR timeline entry for a long natural question', () => {
    const hits = searchFaqEntries(fixtureEntries, 'data subject request fulfillment timeline').hits;
    expect(hits[0]?.id).toBe('dsr-timeline');
  });

  it('ranks a question match first when another entry matches in a variant', () => {
    const entries = [
      makeEntry({
        id: 'variant-hit',
        question: 'Something else entirely',
        variants: ['fast lane'],
      }),
      makeEntry({ id: 'question-hit', question: 'The fast lane guide' }),
    ];
    const hits = searchFaqEntries(entries, 'fast lane').hits;
    expect(hits.map((hit) => hit.id)).toEqual(['question-hit', 'variant-hit']);
  });

  it('finds an entry when only a variant matches the query', () => {
    const hits = searchFaqEntries(fixtureEntries, 'cookie banner').hits;
    expect(hits.map((hit) => hit.id)).toEqual(['consent-banner']);
    expect(hits[0]).toEqual({
      id: 'consent-banner',
      question: 'How do I set up a consent banner?',
      answer: 'Create a banner in Consent Manager and deploy the snippet.',
      url: 'https://docs.transcend.io/faqs#consent-banner',
      links: [],
      products: [DocsProduct.ConsentManagement],
      topic: null,
    });
  });

  it('filters by product', () => {
    const hits = searchFaqEntries(fixtureEntries, 'data subject request', {
      product: DocsProduct.DsrAutomation,
    }).hits;
    expect(hits.map((hit) => hit.id)).toEqual(['dsr-timeline']);
  });

  it('filters by topic', () => {
    const hits = searchFaqEntries(fixtureEntries, 'security certifications', {
      topic: DocsFaqTopic.Security,
    }).hits;
    expect(hits.map((hit) => hit.id)).toEqual(['security-baseline']);
    const wrongTopic = searchFaqEntries(fixtureEntries, 'security certifications', {
      topic: DocsFaqTopic.Compliance,
    }).hits;
    expect(wrongTopic).toEqual([]);
  });

  it('respects the limit and caps it at 20', () => {
    const entries = Array.from({ length: 25 }, (_, index) =>
      makeEntry({ id: `faq-${index}`, question: `How does consent ${index} work?` }),
    );
    expect(searchFaqEntries(entries, 'consent', { limit: 3 }).hits).toHaveLength(3);
    expect(searchFaqEntries(entries, 'consent').hits).toHaveLength(5);
    expect(searchFaqEntries(entries, 'consent', { limit: 50 }).hits).toHaveLength(20);
  });

  it('breaks score ties by id ascending', () => {
    const entries = [
      makeEntry({ id: 'z-last', question: 'How does consent work?' }),
      makeEntry({ id: 'a-first', question: 'How does consent work?' }),
    ];
    expect(searchFaqEntries(entries, 'consent').hits.map((hit) => hit.id)).toEqual([
      'a-first',
      'z-last',
    ]);
  });

  it('ranks the delete entry above a generic how-do-I entry for a delete question', () => {
    const entries = [
      makeEntry({ id: 'generic-how-do-i', question: 'How do I manage my account?' }),
      makeEntry({ id: 'delete-account', question: 'Delete an account' }),
    ];
    const hits = searchFaqEntries(entries, 'How do I delete my account?').hits;
    expect(hits.map((hit) => hit.id)).toEqual(['delete-account', 'generic-how-do-i']);
  });

  it('reports the true totalCount before limit truncation', () => {
    const entries = Array.from({ length: 25 }, (_, index) =>
      makeEntry({ id: `faq-${index}`, question: `How does consent ${index} work?` }),
    );
    const result = searchFaqEntries(entries, 'consent', { limit: 3 });
    expect(result.hits).toHaveLength(3);
    expect(result.totalCount).toBe(25);
  });

  it('returns no hits for an empty index', () => {
    expect(searchFaqEntries([], 'consent')).toEqual({ hits: [], totalCount: 0 });
  });
});

describe('docs_faq_search tool', () => {
  afterEach(() => {
    resetFaqIndexCacheForTests();
    vi.restoreAllMocks();
  });

  it('returns question, answer, url, and links for a match', async () => {
    const tool = createDocsFaqSearchTool(undefined, { fetcher: fixtureFetcher(fixtureEntries) });
    const result = (await tool.handler({ query: 'turnaround time' })) as {
      success: boolean;
      data: Array<{ id: string; question: string; answer: string; url: string; links: string[] }>;
      count: number;
    };
    expect(result.success).toBe(true);
    expect(result.count).toBe(1);
    expect(result.data[0]).toEqual({
      id: 'dsr-timeline',
      question: 'How long does a data subject request take?',
      answer: 'Most data subject requests complete within 30 days.',
      url: 'https://docs.transcend.io/faqs#dsr-timeline',
      links: ['https://docs.transcend.io/docs/dsr'],
      products: [DocsProduct.DsrAutomation],
      topic: null,
    });
  });

  it('fetches the index once and serves later calls from cache', async () => {
    const fetcher = fixtureFetcher(fixtureEntries);
    const tool = createDocsFaqSearchTool(undefined, { fetcher });
    await tool.handler({ query: 'consent banner' });
    await tool.handler({ query: 'DSR cost' });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(FAQ_INDEX_URL, expect.objectContaining({}));
  });

  it('returns an empty result with a clear message when the index is empty', async () => {
    const tool = createDocsFaqSearchTool(undefined, { fetcher: fixtureFetcher([]) });
    const result = (await tool.handler({ query: 'consent banner' })) as {
      success: boolean;
      data: unknown[];
      count: number;
      paginationNote: string;
    };
    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
    expect(result.count).toBe(0);
    expect(result.paginationNote).toContain('FAQ index has no entries yet');
    expect(result.paginationNote).toContain('docs_list');
  });

  it('returns an empty result when nothing matches', async () => {
    const tool = createDocsFaqSearchTool(undefined, { fetcher: fixtureFetcher(fixtureEntries) });
    const result = (await tool.handler({ query: 'quantum flux capacitor' })) as {
      success: boolean;
      data: unknown[];
      paginationNote: string;
    };
    expect(result.data).toEqual([]);
    expect(result.paginationNote).toContain('No FAQ entries matched');
  });

  it('applies product and topic filters through the handler', async () => {
    const tool = createDocsFaqSearchTool(undefined, { fetcher: fixtureFetcher(fixtureEntries) });
    const byProduct = (await tool.handler({
      query: 'data subject request',
      product: DocsProduct.DsrAutomation,
    })) as { data: Array<{ id: string }> };
    expect(byProduct.data.map((hit) => hit.id)).toEqual(['dsr-timeline']);
    const byTopic = (await tool.handler({
      query: 'security certifications',
      topic: DocsFaqTopic.Security,
    })) as { data: Array<{ id: string }> };
    expect(byTopic.data.map((hit) => hit.id)).toEqual(['security-baseline']);
  });

  it('rejects unknown product and topic values at the schema', () => {
    expect(() => DocsFaqSearchSchema.parse({ query: 'x', topic: 'billing' })).toThrow();
    expect(DocsFaqSearchSchema.parse({ query: 'x', product: 'dsr automation' }).product).toBe(
      DocsProduct.DsrAutomation,
    );
  });
});

describe('docs_faq_search error paths', () => {
  afterEach(() => {
    resetFaqIndexCacheForTests();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('names the status and unpublished hint when the fetcher rejects', async () => {
    const fetcher: FaqIndexFetcher = vi.fn(async () => {
      throw new Error(`Failed to fetch ${FAQ_INDEX_URL}: HTTP 404`);
    });
    const tool = createDocsFaqSearchTool(undefined, { fetcher });
    await expect(tool.handler({ query: 'consent banner' })).rejects.toThrow(/HTTP 404/);
    await expect(
      (async () => {
        resetFaqIndexCacheForTests();
        await tool.handler({ query: 'consent banner' });
      })(),
    ).rejects.toThrow(/may not be published yet/);
  });

  it('surfaces a non-OK HTTP status from the default fetcher', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 404,
        json: async () => {
          throw new Error('no body');
        },
      })),
    );
    await expect(getFaqIndex(defaultFaqIndexFetcher)).rejects.toThrow(/HTTP 404/);
    resetFaqIndexCacheForTests();
    await expect(getFaqIndex(defaultFaqIndexFetcher)).rejects.toThrow(/docs_list/);
  });

  it('negative-caches failures for 60s, then refetches after expiry', async () => {
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const fetcher: FaqIndexFetcher = vi.fn(async () => {
      throw new Error(`Failed to fetch ${FAQ_INDEX_URL}: HTTP 404`);
    });
    await expect(getFaqIndex(fetcher)).rejects.toThrow(/HTTP 404/);
    await expect(getFaqIndex(fetcher)).rejects.toThrow(/HTTP 404/);
    expect(fetcher).toHaveBeenCalledTimes(1);
    now += 61_000;
    await expect(getFaqIndex(fetcher)).rejects.toThrow(/HTTP 404/);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('reports true totalCount through the tool when limit truncates hits', async () => {
    const entries = Array.from({ length: 25 }, (_, index) =>
      makeEntry({ id: `faq-${index}`, question: `How does consent ${index} work?` }),
    );
    const tool = createDocsFaqSearchTool(undefined, { fetcher: fixtureFetcher(entries) });
    const result = (await tool.handler({ query: 'consent', limit: 3 })) as {
      data: unknown[];
      totalCount: number;
    };
    expect(result.data).toHaveLength(3);
    expect(result.totalCount).toBe(25);
  });

  it('skips malformed rows and keeps valid entries, including non-https url rejection', async () => {
    const valid = {
      id: 'good',
      question: 'What is Transcend?',
      answer: 'A privacy platform.',
      url: 'https://docs.transcend.io/faqs#good',
    };
    const parsed = parseFaqIndex([
      valid,
      { ...valid, id: 'http-url', url: 'http://docs.transcend.io/faqs#http-url' },
      { ...valid, id: 'relative-url', url: '/faqs#relative' },
      { id: 'no-question', answer: 'x', url: 'https://docs.transcend.io/faqs#x' },
      'not-an-object',
      null,
    ]);
    expect(parsed.map((entry) => entry.id)).toEqual(['good']);
    const fetcher: FaqIndexFetcher = async () => [valid, { id: 'bad' }];
    const entries = await getFaqIndex(fetcher);
    expect(entries.map((entry) => entry.id)).toEqual(['good']);
  });

  it('drops unknown products and nulls an unknown topic instead of failing the index', () => {
    const parsed = parseFaqIndex([
      {
        id: 'future-topic',
        question: 'A question from a newer publisher version?',
        answer: 'An answer.',
        url: 'https://docs.transcend.io/faqs#future-topic',
        products: ['DSR Automation', 'Brand New Product'],
        topic: 'brand-new-topic',
      },
    ]);
    expect(parsed).toEqual([
      expect.objectContaining({ products: [DocsProduct.DsrAutomation], topic: null }),
    ]);
  });
});

describe('getFaqIndex', () => {
  afterEach(() => {
    resetFaqIndexCacheForTests();
    vi.restoreAllMocks();
  });

  it('parses entries and fills defaults for omitted fields', async () => {
    const fetcher: FaqIndexFetcher = async () => [
      {
        id: 'minimal',
        question: 'What is Transcend?',
        answer: 'A privacy platform.',
        url: 'https://docs.transcend.io/faqs#minimal',
        topic: null,
      },
    ];
    const entries = await getFaqIndex(fetcher);
    expect(entries).toEqual([
      {
        id: 'minimal',
        question: 'What is Transcend?',
        variants: [],
        answer: 'A privacy platform.',
        url: 'https://docs.transcend.io/faqs#minimal',
        products: [],
        topic: null,
        links: [],
        corpusIds: [],
      },
    ]);
  });
});
