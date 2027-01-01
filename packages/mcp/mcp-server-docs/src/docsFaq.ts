import { z } from '@transcend-io/mcp-server-base';
import { DocsFaqTopic, DocsProduct } from '@transcend-io/privacy-types';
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
/** How long a failed index fetch is replayed without refetching. */
const NEGATIVE_CACHE_TTL_MS = 60_000;
/**
 * FAQ question filler dropped before overlap scoring. Natural-language queries
 * share many of these with unrelated entries (for example "How do I delete my
 * account?" vs "How do I manage my account?"); without filtering, shared
 * question-weight hits on filler tokens outrank the entry that matches intent.
 */
const STOPWORDS = new Set([
  'a',
  'about',
  'am',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'been',
  'being',
  'by',
  'can',
  'could',
  'do',
  'does',
  'did',
  'for',
  'from',
  'how',
  'i',
  'if',
  'in',
  'is',
  'it',
  'its',
  'may',
  'me',
  'might',
  'my',
  'of',
  'on',
  'or',
  'our',
  'shall',
  'should',
  'so',
  'than',
  'that',
  'the',
  'their',
  'them',
  'then',
  'there',
  'these',
  'they',
  'this',
  'those',
  'to',
  'was',
  'we',
  'were',
  'what',
  'when',
  'where',
  'who',
  'whom',
  'why',
  'will',
  'with',
  'would',
  'you',
  'your',
  'yours',
]);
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
  products: DocsProduct[];
  /** Topic area, or `null` when the entry sits in a product area. */
  topic: DocsFaqTopic | null;
  /** Absolute URLs linked from the answer. */
  links: string[];
  /** Corpus IDs this entry came from. */
  corpusIds: string[];
}

/**
 * Known enum values from the publisher. The docs app deploys ahead of this
 * package, so unknown products drop and an unknown topic becomes `null`
 * instead of failing the whole index.
 */
const docsProductValues = new Set<string>(Object.values(DocsProduct));
const docsFaqTopicValues = new Set<string>(Object.values(DocsFaqTopic));

const FaqEntrySchema = z.object({
  id: z.string(),
  question: z.string(),
  variants: z.array(z.string()).default([]),
  answer: z.string(),
  url: z.string().refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'url must be an absolute https URL'),
  products: z
    .array(z.string())
    .default([])
    .transform((values) => values.filter((value) => docsProductValues.has(value)) as DocsProduct[]),
  topic: z
    .string()
    .nullish()
    .transform((value) =>
      value != null && docsFaqTopicValues.has(value) ? (value as DocsFaqTopic) : null,
    ),
  links: z.array(z.string()).default([]),
  corpusIds: z.array(z.string()).default([]),
});

/** Parses faqs.json, skipping invalid entries so one bad row cannot fail the whole index. Throws when the top level is not an array. */
export function parseFaqIndex(raw: unknown): FaqEntry[] {
  const rows = z.array(z.unknown()).parse(raw);
  const entries: FaqEntry[] = [];
  for (const row of rows) {
    const parsed = FaqEntrySchema.safeParse(row);
    if (parsed.success) {
      entries.push(parsed.data);
    }
  }
  return entries;
}

/**
 * Fetches the raw faqs.json payload. Injectable so tests can pass a fixture
 * fetcher. The default fetcher reads {@link FAQ_INDEX_URL} with no credential.
 */
export type FaqIndexFetcher = (url: string, options?: { signal?: AbortSignal }) => Promise<unknown>;

/** Combines the caller signal (lru-cache always passes one) with the fetch timeout. */
function withFetchTimeout(signal: AbortSignal | undefined): AbortSignal {
  const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS);
  if (!signal) {
    return timeout;
  }
  return typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : signal;
}

export const defaultFaqIndexFetcher: FaqIndexFetcher = async (url, { signal } = {}) => {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: withFetchTimeout(signal),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  }
  return response.json();
};

interface FaqFetchContext {
  fetcher: FaqIndexFetcher;
}

/** Cause and time of the most recent failed index fetch, replayed for the negative-cache window. */
let lastFaqIndexError: unknown;
let lastFaqIndexErrorAt = 0;

/** Builds the error shown when the FAQ index cannot be loaded. Names the HTTP status when present. */
export function faqIndexUnavailableError(cause: unknown): Error {
  const detail = cause instanceof Error ? cause.message : String(cause);
  return new Error(
    `FAQ index unavailable: failed to fetch ${FAQ_INDEX_URL}: ${detail}. ` +
      'The FAQ index may not be published yet. Call docs_list for full documentation search.',
  );
}

const faqIndexCache = new LRUCache<string, FaqEntry[], FaqFetchContext>({
  max: MAX_FAQ_CACHE_ENTRIES,
  ttl: DEFAULT_FAQ_INDEX_TTL_MS,
  allowStale: true,
  allowStaleOnFetchRejection: true,
  fetchMethod: async (_key, _stale, { signal, context }) => {
    try {
      const raw = await context.fetcher(FAQ_INDEX_URL, { signal });
      const entries = parseFaqIndex(raw);
      lastFaqIndexError = undefined;
      lastFaqIndexErrorAt = 0;
      return entries;
    } catch (error) {
      // allowStaleOnFetchRejection swallows the rejection when nothing is cached, so keep the cause.
      lastFaqIndexError = error;
      lastFaqIndexErrorAt = Date.now();
      throw error;
    }
  },
});

/** Returns the parsed faqs.json index (cached with TTL), using the given fetcher. */
export async function getFaqIndex(
  fetcher: FaqIndexFetcher = defaultFaqIndexFetcher,
): Promise<FaqEntry[]> {
  if (
    lastFaqIndexError !== undefined &&
    Date.now() - lastFaqIndexErrorAt < NEGATIVE_CACHE_TTL_MS &&
    !faqIndexCache.peek(FAQ_CACHE_KEY)
  ) {
    throw faqIndexUnavailableError(lastFaqIndexError);
  }
  let result: FaqEntry[] | undefined;
  try {
    result = await faqIndexCache.fetch(FAQ_CACHE_KEY, { context: { fetcher } });
  } catch (error) {
    throw faqIndexUnavailableError(error);
  }
  if (!result) {
    throw faqIndexUnavailableError(lastFaqIndexError ?? 'empty response');
  }
  return result;
}

/** Clears the FAQ index cache (for tests). */
export function resetFaqIndexCacheForTests(): void {
  faqIndexCache.clear();
  lastFaqIndexError = undefined;
  lastFaqIndexErrorAt = 0;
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
  /** Products this entry applies to, so callers can discover valid product filter values. */
  products: DocsProduct[];
  /** Topic area, or `null` when the entry sits in a product area. */
  topic: DocsFaqTopic | null;
}

function stemToken(token: string): string {
  // Light stemming only: drop a trailing plural "s" (but not "ss"). Applied to both
  // query and entry tokens, so matching stays symmetric.
  return token.length > 3 && token.endsWith('s') && !token.endsWith('ss')
    ? token.slice(0, -1)
    : token;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token !== '' && !STOPWORDS.has(token))
      .map(stemToken),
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
 * descending, then by ID ascending, so ties are stable across calls. Filters apply
 * before scoring. `totalCount` counts all matches before the limit truncates hits.
 */
export function searchFaqEntries(
  entries: FaqEntry[],
  query: string,
  options: {
    /** Keep only entries tagged with this product. */
    product?: DocsProduct;
    /** Keep only entries with this topic. */
    topic?: DocsFaqTopic;
    /** Maximum hits to return. Defaults to 5, capped at 20. */
    limit?: number;
  } = {},
): { hits: FaqSearchHit[]; totalCount: number } {
  const queryTokens = tokenize(query);
  if (queryTokens.size === 0) {
    return { hits: [], totalCount: 0 };
  }
  const product = options.product?.trim().toLowerCase();
  const topic = options.topic?.trim().toLowerCase();

  const ranked = entries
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
    .sort((left, right) => right.score - left.score || left.entry.id.localeCompare(right.entry.id));
  return {
    hits: ranked.slice(0, clampLimit(options.limit)).map(({ entry }) => ({
      id: entry.id,
      question: entry.question,
      answer: entry.answer,
      url: entry.url,
      links: entry.links,
      products: entry.products,
      topic: entry.topic,
    })),
    totalCount: ranked.length,
  };
}
