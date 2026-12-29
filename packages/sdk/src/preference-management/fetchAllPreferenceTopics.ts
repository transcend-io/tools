import type { PreferenceTopic } from '@transcend-io/preference-upload-core';
import type { Logger } from '@transcend-io/utils';
import type { GraphQLClient } from 'graphql-request';

import { makeGraphQLRequest } from '../api/makeGraphQLRequest.js';
import { PREFERENCE_TOPICS } from './gqls/preferenceTopic.js';

const PAGE_SIZE = 20;

/**
 * Fetch all preference topics in the organization
 *
 * @param client - GraphQL client
 * @param options - Options
 * @returns All preference topics in the organization
 */
export async function fetchAllPreferenceTopics(
  client: GraphQLClient,
  options: {
    /** Logger instance */
    logger?: Logger;
  } = {},
): Promise<PreferenceTopic[]> {
  const { logger } = options;
  const preferenceTopics: PreferenceTopic[] = [];
  let offset = 0;

  let shouldContinue = false;
  do {
    const {
      preferenceTopics: { nodes },
    } = await makeGraphQLRequest<{
      /** Preference topics */
      preferenceTopics: {
        /** List */
        nodes: PreferenceTopic[];
      };
    }>(client, PREFERENCE_TOPICS, {
      logger,
      variables: { first: PAGE_SIZE, offset },
    });
    preferenceTopics.push(...nodes);
    offset += PAGE_SIZE;
    shouldContinue = nodes.length === PAGE_SIZE;
  } while (shouldContinue);

  return preferenceTopics.sort((a, b) =>
    `${a.slug}:${a.purpose.trackingType}`.localeCompare(`${b.slug}:${b.purpose.trackingType}`),
  );
}
