import type { Logger } from '@transcend-io/utils';
import { GraphQLClient } from 'graphql-request';

import { makeGraphQLRequest } from '../api/makeGraphQLRequest.js';
import {
  AUDITOR_SCHEDULES,
  type TranscendAuditorScheduleGql,
  type TranscendCliAuditorSchedulesResponse,
} from './gqls/auditorSchedules.js';

const PAGE_SIZE = 50;

/**
 * Fetch all Web Auditor schedules in the organization
 *
 * @param client - GraphQL client
 * @param options - Options
 * @returns All schedules, in the order the API returns them
 */
export async function fetchAllAuditorSchedules(
  client: GraphQLClient,
  options: {
    /** Logger instance */
    logger?: Logger;
  } = {},
): Promise<TranscendAuditorScheduleGql[]> {
  const { logger } = options;
  const schedules: TranscendAuditorScheduleGql[] = [];
  let offset = 0;

  let shouldContinue = false;
  do {
    const {
      auditorSchedules: { nodes },
    } = await makeGraphQLRequest<TranscendCliAuditorSchedulesResponse>(client, AUDITOR_SCHEDULES, {
      variables: {
        first: PAGE_SIZE,
        offset,
      },
      logger,
    });
    schedules.push(...nodes);
    offset += PAGE_SIZE;
    shouldContinue = nodes.length === PAGE_SIZE;
  } while (shouldContinue);

  return schedules;
}
