import { mapSeries, type Logger } from '@transcend-io/utils';
import { GraphQLClient } from 'graphql-request';

import { makeGraphQLRequest, NOOP_LOGGER } from '../api/makeGraphQLRequest.js';
import type { WebAuditorTestInput } from '../transcend-yml/codecs.js';
import { buildAuditorScheduleFields } from './buildAuditorGraphQLInput.js';
import { warnSiteCheckAssertionMismatch } from './warnSiteCheckAssertionMismatch.js';
import { fetchAllAuditorSchedules } from './fetchAllAuditorSchedules.js';
import { CREATE_AUDITOR_SCHEDULE, UPDATE_AUDITOR_SCHEDULE } from './gqls/auditorSchedules.js';

/**
 * Sync Web Auditor tests that carry a schedule block to Web Auditor schedules.
 * Tests are matched to existing schedules by title: a scheduled test updates the
 * schedule with its title, or creates a new one. Tests without a schedule block
 * are skipped entirely. Schedules missing from the file are never deleted.
 *
 * @param client - GraphQL client
 * @param tests - Web Auditor tests to sync
 * @param options - Options
 * @returns True upon success, false upon failure
 * @throws When two tests share the same title
 */
export async function syncWebAuditorTests(
  client: GraphQLClient,
  tests: WebAuditorTestInput[],
  options: {
    /** Logger instance */
    logger?: Logger;
  } = {},
): Promise<boolean> {
  const { logger = NOOP_LOGGER } = options;

  const titles = tests.map(({ title }) => title);
  const duplicateTitles = titles.filter((title, index) => titles.indexOf(title) !== index);
  if (duplicateTitles.length > 0) {
    throw new Error(
      `Failed to upload Web Auditor tests as there were non-unique titles found: ${[
        ...new Set(duplicateTitles),
      ].join(',')}`,
    );
  }

  const scheduledTests = tests.filter((test) => test.schedule !== undefined);
  logger.info(`Syncing "${scheduledTests.length}" Web Auditor tests...`);
  if (scheduledTests.length === 0) {
    return true;
  }

  try {
    const existingSchedules = await fetchAllAuditorSchedules(client, { logger });
    const existingByTitle = new Map(
      existingSchedules
        .filter((schedule) => schedule.title)
        .map((schedule) => [schedule.title!, schedule]),
    );

    await mapSeries(scheduledTests, async (test) => {
      warnSiteCheckAssertionMismatch(test, logger);
      const schedule = test.schedule!;
      const existing = existingByTitle.get(test.title);
      if (existing) {
        const fields = buildAuditorScheduleFields(test, schedule, { isUpdate: true });
        logger.info(`Updating Web Auditor schedule "${test.title}"...`);
        await makeGraphQLRequest(client, UPDATE_AUDITOR_SCHEDULE, {
          variables: {
            input: {
              ...fields,
              id: existing.id,
            },
          },
          logger,
        });
      } else {
        const fields = buildAuditorScheduleFields(test, schedule);
        logger.info(`Creating Web Auditor schedule "${test.title}"...`);
        await makeGraphQLRequest(client, CREATE_AUDITOR_SCHEDULE, {
          variables: {
            input: fields,
          },
          logger,
        });
      }
    });
    logger.info(`Successfully synced ${scheduledTests.length} Web Auditor tests!`);
    return true;
  } catch (err) {
    logger.error(`Failed to sync Web Auditor tests! - ${(err as Error).message}`);
    return false;
  }
}
