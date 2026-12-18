import { map, type Logger } from '@transcend-io/utils';
import type { GraphQLClient } from 'graphql-request';

import type { Identifier } from '../data-inventory/fetchAllIdentifiers.js';
import { syncEnricher, type DataSubjectRef } from '../dsr-automation/syncEnrichers.js';
import type { EnricherInput } from './codecs.js';

const CONCURRENCY = 10;

/**
 * Sync preflight checks (enrichers) from transcend.yml
 *
 * @param client - GraphQL client
 * @param options - Options
 */
export async function syncPreflightChecks(
  client: GraphQLClient,
  {
    preflights,
    identifierByName,
    dataSubjectsByName,
    logger,
    onError,
  }: {
    /** Preflight checks to sync */
    preflights: EnricherInput[];
    /** Index of identifiers in the organization */
    identifierByName: { [name in string]: Identifier };
    /** Lookup data subject by name */
    dataSubjectsByName: { [name in string]: DataSubjectRef };
    /** Logger instance */
    logger: Logger;
    /** Called once per preflight check that fails to sync */
    onError: (message: string, title: string) => void;
  },
): Promise<void> {
  logger.info(`Syncing "${preflights.length}" preflight checks...`);
  await map(
    preflights,
    async (preflight) => {
      logger.info(`Syncing preflight check "${preflight.title}"...`);
      try {
        await syncEnricher(client, {
          input: preflight,
          identifierByName,
          dataSubjectsByName,
          logger,
        });
        logger.info(`Successfully synced preflight check "${preflight.title}"!`);
      } catch (err) {
        onError((err as Error).message, preflight.title);
        logger.error(
          `Failed to sync preflight check "${preflight.title}"! - ${(err as Error).message}`,
        );
      }
    },
    {
      concurrency: CONCURRENCY,
    },
  );
  logger.info(`Synced "${preflights.length}" preflight checks!`);
}
