import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  FAQ_INDEX_URL,
  getFaqIndex,
  resetFaqIndexCacheForTests,
  searchFaqEntries,
  type FaqEntry,
  type FaqIndexFetcher,
} from '../src/docsFaq.js';
import { createDocsFaqSearchTool } from '../src/tools/docs_faq_search.js';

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
    products: ['DSR Automation'],
    topic: 'data subject requests',
    links: ['https://docs.transcend.io/docs/dsr'],
  }),
  makeEntry({
    id: 'consent-banner',
    question: 'How do I set up a consent banner?',
    variants: ['Add a cookie banner to my site'],
    answer: 'Create a banner in Consent Manager and deploy the snippet.',
    products: ['Consent Manager'],
    topic: 'consent',
  }),
  makeEntry({
    id: 'dsr-billing',
    question: 'What does DSR Automation cost?',
    variants: [],
    answer: 'Pricing depends on volume.',
    products: ['DSR Automation'],
    topic: 'billing',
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
    const hits = searchFaqEntries(fixtureEntries, 'data subject request fulfillment timeline');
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
    const hits = searchFaqEntries(entries, 'fast lane');
    expect(hits.map((hit) => hit.id)).toEqual(['question-hit', 'variant-hit']);
  });

  it('finds an entry when only a variant matches the query', () => {
    const hits = searchFaqEntries(fixtureEntries, 'cookie banner');
    expect(hits.map((hit) => hit.id)).toEqual(['consent-banner']);
    expect(hits[0]).toEqual({
      id: 'consent-banner',
      question: 'How do I set up a consent banner?',
      answer: 'Create a banner in Consent Manager and deploy the snippet.',
      url: 'https://docs.transcend.io/faqs#consent-banner',
      links: [],
    });
  });

  it('filters by product case-insensitively', () => {
    const hits = searchFaqEntries(fixtureEntries, 'data subject request', {
      product: 'dsr automation',
    });
    expect(hits.map((hit) => hit.id)).toEqual(['dsr-timeline']);
  });

  it('filters by topic', () => {
    const hits = searchFaqEntries(fixtureEntries, 'data subject request', { topic: 'billing' });
    expect(hits).toEqual([]);
    const billing = searchFaqEntries(fixtureEntries, 'cost pricing', { topic: 'billing' });
    expect(billing.map((hit) => hit.id)).toEqual(['dsr-billing']);
  });

  it('respects the limit and caps it at 20', () => {
    const entries = Array.from({ length: 25 }, (_, index) =>
      makeEntry({ id: `faq-${index}`, question: `How does consent ${index} work?` }),
    );
    expect(searchFaqEntries(entries, 'consent', { limit: 3 })).toHaveLength(3);
    expect(searchFaqEntries(entries, 'consent')).toHaveLength(5);
    expect(searchFaqEntries(entries, 'consent', { limit: 50 })).toHaveLength(20);
  });

  it('breaks score ties by id ascending', () => {
    const entries = [
      makeEntry({ id: 'z-last', question: 'How does consent work?' }),
      makeEntry({ id: 'a-first', question: 'How does consent work?' }),
    ];
    expect(searchFaqEntries(entries, 'consent').map((hit) => hit.id)).toEqual([
      'a-first',
      'z-last',
    ]);
  });

  it('returns no hits for an empty index', () => {
    expect(searchFaqEntries([], 'consent')).toEqual([]);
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
    const result = (await tool.handler({
      query: 'data subject request',
      product: 'DSR Automation',
      topic: 'data subject requests',
    })) as { data: Array<{ id: string }> };
    expect(result.data.map((hit) => hit.id)).toEqual(['dsr-timeline']);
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
