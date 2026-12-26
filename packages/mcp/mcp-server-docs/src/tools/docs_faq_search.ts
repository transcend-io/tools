import { createListResult, defineTool, z, type ToolClients } from '@transcend-io/mcp-server-base';
import { DocsFaqTopic } from '@transcend-io/privacy-types';

import { getFaqIndex, searchFaqEntries, type FaqIndexFetcher } from '../docsFaq.js';
import { DocsProductSchema } from './docs_list.js';

const docsFaqTopicValues = Object.values(DocsFaqTopic) as [DocsFaqTopic, ...DocsFaqTopic[]];

export const DocsFaqTopicSchema = z.enum(docsFaqTopicValues, {
  message: `Unknown topic. Valid topics: ${docsFaqTopicValues.join(', ')}.`,
});

export const DocsFaqSearchSchema = z.object({
  query: z
    .string()
    .trim()
    .min(1, 'query was empty. Pass a customer or prospect question, or a few distinctive terms.')
    .describe('Customer question or distinctive terms. Call first for short factual questions.'),
  product: DocsProductSchema.optional().describe('Only this product.'),
  topic: DocsFaqTopicSchema.optional().describe('Only this topic.'),
  limit: z.number().int().min(1).max(20).optional().describe('Max results (default 5, max 20).'),
});
export type DocsFaqSearchInput = z.infer<typeof DocsFaqSearchSchema>;

export function createDocsFaqSearchTool(
  _clients?: ToolClients,
  options: {
    /** Injectable FAQ index fetcher for tests. Defaults to the live faqs.json fetch. */
    fetcher?: FaqIndexFetcher;
  } = {},
) {
  return defineTool({
    name: 'docs_faq_search',
    description:
      'Search published FAQ answers for common customer questions. Call first for short ' +
      'factual questions, then docs_list/docs_fetch for depth. No sign-in needed.',
    category: 'Documentation',
    readOnly: true,
    requireAuth: false,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    zodSchema: DocsFaqSearchSchema,
    handler: async ({ query, product, topic, limit }) => {
      const entries = await getFaqIndex(options.fetcher);
      const { hits, totalCount } = searchFaqEntries(entries, query, { product, topic, limit });
      if (hits.length === 0) {
        return createListResult([], {
          totalCount: 0,
          paginationNote:
            entries.length === 0
              ? 'The FAQ index has no entries yet. Call docs_list with query for full ' +
                'documentation search.'
              : 'No FAQ entries matched this search. Call docs_list with query for full ' +
                'documentation search.',
        });
      }
      return createListResult(hits, { totalCount });
    },
  });
}
