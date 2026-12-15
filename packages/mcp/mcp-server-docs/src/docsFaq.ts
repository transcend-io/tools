import { z } from '@transcend-io/mcp-server-base';
import { LRUCache } from 'lru-cache';

/** Public FAQ index URL (faqs.json). */
export const FAQ_INDEX_URL = 'https://docs.transcend.io/faqs.json';

const FAQ_CACHE_KEY = 'faqs';
/** Same TTL as the llms.txt index in docsIndex.ts. */
const DEFAULT_FAQ_INDEX_TTL_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8_000;
const MAX_FAQ_CACHE_ENTRIES = 5;
/** Score weight for a query token found in the question. */
const QUESTION_WEIGHT = 10;
/** Score weight for a query token found in a question variant. */
const VARIANT_WEIGHT = 8;
/** Score weight for a query token found only in the answer. */
const ANSWER_WEIGHT = 1;
const DEFAULT_SEARCH_LIMIT = 5;
const MAX_SEARCH_LIMIT = 20;

/** A single entry from faqs.json. */
export interface FaqEntry {
  /** Stable entry ID, also the anchor in {@link FaqEntry.url}. */
  id: string;
  /** Canonical question text. */
  question: string;
  /** Alternate phrasings of the question. Empty when the publisher gives none. */
  variants: string[];
  /** Short published answer. */
  answer: string;
  /** Absolute URL to the FAQ entry, with its `#id` anchor. */
  url: string;
  /** Products this entry applies to. Empty when untagged. */
  products: string[];
  /** Topic label, or `null` when the entry has none. */
  topic: string | null;
  /** Absolute URLs linked from the answer. */
  links: string[];
  /** Corpus IDs this entry came from. */
  corpusIds: string[];
}

const FaqEntrySchema = z.object({
  id: z.string(),
  question: z.string(),
  variants: z.array(z.string()).default([]),
  answer: z.string(),
  url: z.string(),
  products: z.array(z.string()).default([]),
  topic: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
  links: z.array(z.string()).default([]),
  corpusIds: z.array(z.string()).default([]),
});

/** Parses and validates faqs.json. Throws when the shape is invalid. */
export function parseFaqIndex(raw: unknown): FaqEntry[] {
  return z.array(FaqEntrySchema).parse(raw);
}

/**
 * Fetches the raw faqs.json payload. Injectable so tests can pass a fixture
 * fetcher. The default fetcher reads {@link FAQ_INDEX_URL} with no credential.
 */
export type FaqIndexFetcher = (url: string, options?: { signal?: AbortSignal }) => Promise<unknown>;

export const defaultFaqIndexFetcher: FaqIndexFetcher = async (url, { signal } = {}) => {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: signal ?? AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  }
  return response.json();
};

interface FaqFetchContext {
  fetcher: FaqIndexFetcher;
}

const faqIndexCache = new LRUCache<string, FaqEntry[], FaqFetchContext>({
  max: MAX_FAQ_CACHE_ENTRIES,
  ttl: DEFAULT_FAQ_INDEX_TTL_MS,
  allowStale: true,
  allowStaleOnFetchRejection: true,
  fetchMethod: async (_key, _stale, { signal, context }) => {
    const raw = await context.fetcher(FAQ_INDEX_URL, { signal });
    return parseFaqIndex(raw);
  },
});

/** Returns the parsed faqs.json index (cached with TTL), using the given fetcher. */
export async function getFaqIndex(
  fetcher: FaqIndexFetcher = defaultFaqIndexFetcher,
): Promise<FaqEntry[]> {
  const result = await faqIndexCache.fetch(FAQ_CACHE_KEY, { context: { fetcher } });
  if (!result) {
    throw new Error('Failed to load FAQ index');
  }
  return result;
}

/** Clears the FAQ index cache (for tests). */
export function resetFaqIndexCacheForTests(): void {
  faqIndexCache.clear();
}

/** One ranked FAQ search result. */
export interface FaqSearchHit {
  /** Stable entry ID. */
  id: string;
  /** Canonical question text. */
  question: string;
  /** Short published answer. */
  answer: string;
  /** Absolute URL to the FAQ entry, with its `#id` anchor. */
  url: string;
  /** Absolute URLs linked from the answer. */
  links: string[];
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  );
}

function scoreEntry(entry: FaqEntry, queryTokens: Set<string>): number {
  const questionTokens = tokenize(entry.question);
  const variantTokens = new Set<string>();
  for (const variant of entry.variants) {
    for (const token of tokenize(variant)) {
      variantTokens.add(token);
    }
  }
  const answerTokens = tokenize(entry.answer);
  let score = 0;
  for (const token of queryTokens) {
    if (questionTokens.has(token)) {
      score += QUESTION_WEIGHT;
    }
    if (variantTokens.has(token)) {
      score += VARIANT_WEIGHT;
    }
    if (answerTokens.has(token)) {
      score += ANSWER_WEIGHT;
    }
  }
  return score;
}

function clampLimit(requested: number | undefined): number {
  if (requested === undefined || !Number.isFinite(requested)) {
    return DEFAULT_SEARCH_LIMIT;
  }
  return Math.min(MAX_SEARCH_LIMIT, Math.max(1, Math.floor(requested)));
}

/**
 * Scores FAQ entries by token overlap with the query. Question and variant
 * matches weigh far more than answer matches. Results sort by score
 * descending, then by ID ascending, so ties are stable across calls.
 */
export function searchFaqEntries(
  entries: FaqEntry[],
  query: string,
  options: {
    /** Keep only entries tagged with this product (case-insensitive). */
    product?: string;
    /** Keep only entries with this topic (case-insensitive). */
    topic?: string;
    /** Maximum hits to return. Defaults to 5, capped at 20. */
    limit?: number;
  } = {},
): FaqSearchHit[] {
  const queryTokens = tokenize(query);
  if (queryTokens.size === 0) {
    return [];
  }
  const product = options.product?.trim().toLowerCase();
  const topic = options.topic?.trim().toLowerCase();

  return entries
    .filter((entry) => {
      if (product && !entry.products.some((value) => value.trim().toLowerCase() === product)) {
        return false;
      }
      if (topic && entry.topic?.trim().toLowerCase() !== topic) {
        return false;
      }
      return true;
    })
    .map((entry) => ({ entry, score: scoreEntry(entry, queryTokens) }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score || left.entry.id.localeCompare(right.entry.id))
    .slice(0, clampLimit(options.limit))
    .map(({ entry }) => ({
      id: entry.id,
      question: entry.question,
      answer: entry.answer,
      url: entry.url,
      links: entry.links,
    }));
}
