import { ConsentPreferenceResponse } from '@transcend-io/preference-upload-core';
import { PreferenceQueryResponseItem } from '@transcend-io/privacy-types';
import { decodeCodec } from '@transcend-io/type-utils';
import { extractErrorMessage, map, splitInHalf, type Logger } from '@transcend-io/utils';
import type { Got } from 'got';
import { chunk } from 'lodash-es';

import { NOOP_LOGGER } from '../api/makeGraphQLRequest.js';
import { withTransientRetry } from '../api/withTransientRetry.js';

/** Identifier input for preference store query */
export type PreferenceStoreIdentifier = {
  /** The value of the identifier */
  value: string;
  /** The name of the identifier (for example email). Optional for backward compatibility */
  name?: string;
};

function toQueryIdentifiers(
  group: PreferenceStoreIdentifier[],
): { value: string; name?: string }[] {
  return group.map(({ value, name }) => (name ? { value, name } : { value }));
}

/**
 * Grab the current consent preference values for a list of identifiers.
 *
 * Uses recursive split-on-validation: if a group fails with
 * "did not pass validation", it is halved and retried. Singletons
 * that still fail are skipped.
 *
 * @param sombra - Backend to make API call to
 * @param options - Options
 * @returns Plaintext context information
 */
export async function getPreferencesForIdentifiers(
  sombra: Pick<Got, 'post'>,
  {
    identifiers,
    partitionKey,
    skipLogging = false,
    logInterval = 10000,
    concurrency = 40,
    logger = NOOP_LOGGER,
    onProgress,
  }: {
    /** The list of identifiers to look up */
    identifiers: PreferenceStoreIdentifier[];
    /** The partition key to look up */
    partitionKey: string;
    /** Whether to skip logging */
    skipLogging?: boolean;
    /** Log every N identifiers fetched when skipLogging is false */
    logInterval?: number;
    /** Concurrency for requests (default 40) */
    concurrency?: number;
    /** Logger */
    logger?: Logger;
    /** Optional progress callback (completed count, total identifiers) */
    onProgress?: (completed: number, total: number) => void;
  },
): Promise<PreferenceQueryResponseItem[]> {
  const results: PreferenceQueryResponseItem[] = [];
  const groupedIdentifiers = chunk(identifiers, 100);

  const t0 = new Date().getTime();

  let total = 0;

  const maybeLogProgress = (delta: number): void => {
    total += delta;
    onProgress?.(total, identifiers.length);

    if (skipLogging) return;
    const shouldLog =
      total % logInterval === 0 ||
      Math.floor((total - delta) / logInterval) < Math.floor(total / logInterval);
    if (shouldLog) {
      logger.info(
        `Fetched ${total}/${identifiers.length} user preferences from partition ${partitionKey}`,
      );
    }
  };

  const postGroupWithRetries = async (
    group: PreferenceStoreIdentifier[],
  ): Promise<PreferenceQueryResponseItem[]> => {
    const filterIdentifiers = toQueryIdentifiers(group);
    const rawResult = await withTransientRetry(
      'Preference Query',
      () =>
        sombra
          .post(`v1/preferences/${partitionKey}/query`, {
            json: {
              filter: { identifiers: filterIdentifiers },
              limit: group.length,
            },
          })
          .json(),
      {
        logger,
        onRetry: (attempt, _err, msg) => {
          logger.warn(
            `[RETRY v1/preferences/${partitionKey}/query] ` +
              `group size=${group.length} partition=${partitionKey} attempt=${attempt}: ${msg}`,
          );
        },
      },
    );

    const result = decodeCodec(ConsentPreferenceResponse, rawResult);
    return result.nodes;
  };

  /**
   * Recursively process a group:
   * - Try to fetch in one go.
   * - If it fails with "did not pass validation", split into halves and recurse.
   * - If the group is a singleton and still fails validation, skip it.
   */
  const processGroup = async (group: PreferenceStoreIdentifier[]): Promise<void> => {
    try {
      const nodes = await postGroupWithRetries(group);
      results.push(...nodes);
      maybeLogProgress(group.length);
    } catch (err) {
      const msg = extractErrorMessage(err);

      if (/did not pass validation/i.test(msg)) {
        if (group.length === 1) {
          const only = group[0]!;
          const idLabel = only.name ? `${only.value} (${only.name})` : only.value;
          logger.warn(`Skipping identifier "${idLabel}": ${msg}`);
          maybeLogProgress(1);
          return;
        }

        const [left, right] = splitInHalf(group);
        logger.warn(
          `Group of ${group.length} did not pass validation. Splitting into ${left.length} and ${right.length}.`,
        );
        await processGroup(left);
        await processGroup(right);
        return;
      }

      throw err;
    }
  };

  await map(
    groupedIdentifiers,
    async (group) => {
      await processGroup(group);
    },
    { concurrency },
  );

  const t1 = new Date().getTime();
  const totalTime = t1 - t0;

  if (!skipLogging) {
    logger.info(`Completed download in "${totalTime / 1000}" seconds.`);
  }

  return results;
}
