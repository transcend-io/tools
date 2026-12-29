import { PersistedState } from '@transcend-io/persisted-state';
import {
  checkIfPendingPreferenceUpdatesAreNoOp,
  checkIfPendingPreferenceUpdatesCauseConflict,
  getPreferenceUpdatesFromRow,
  getUniquePreferenceIdentifierNamesFromRow,
  FileFormatState,
  type PendingSafePreferenceUpdates,
  type PendingWithConflictPreferenceUpdates,
  type PreferenceTopic,
  type PreferenceUploadProgress,
  type RequestUploadReceipts,
  type SkippedPreferenceUpdates,
} from '@transcend-io/preference-upload-core';
import type { PreferenceQueryResponseItem } from '@transcend-io/privacy-types';
import { getPreferencesForIdentifiers, type Identifier } from '@transcend-io/sdk';
import type { ObjByString } from '@transcend-io/type-utils';
import colors from 'colors';
import type { Got } from 'got';
import { keyBy, uniqBy } from 'lodash-es';

import { logger } from '../../../logger.js';
import { parsePreferenceAndPurposeValuesFromCsv } from './parsePreferenceAndPurposeValuesFromCsv.js';
import { parsePreferenceFileFormatFromCsv } from './parsePreferenceFileFormatFromCsv.js';
import { parsePreferenceIdentifiersFromCsv } from './parsePreferenceIdentifiersFromCsv.js';

/**
 * Parse a preference CSV using a FileFormatState column-mapping config.
 *
 * @param rawPreferences - The preferences to parse
 * @param options - Options
 * @param schemaState - The schema state to use for parsing the file
 * @returns Pending safe, conflict, and skipped update buckets
 */
export async function parsePreferenceManagementCsvWithCache(
  rawPreferences: Record<string, string>[],
  {
    file,
    sombra,
    purposeSlugs,
    preferenceTopics,
    partitionKey,
    skipExistingRecordCheck,
    forceTriggerWorkflows,
    orgIdentifiers,
    allowedIdentifierNames,
    identifierColumns,
    downloadIdentifierConcurrency,
    identifierDownloadLogInterval,
    columnsToIgnore,
    onProgress,
    nonInteractive = false,
  }: {
    /** File to parse */
    file: string;
    /** The purpose slugs that are allowed to be updated */
    purposeSlugs: string[];
    /** The preference topics */
    preferenceTopics: PreferenceTopic[];
    /** Sombra got instance */
    sombra: Pick<Got, 'post'>;
    /** Partition key */
    partitionKey: string;
    /** Whether to skip the check for existing records. SHOULD ONLY BE USED FOR INITIAL UPLOAD */
    skipExistingRecordCheck: boolean;
    /** Whether to force workflow triggers */
    forceTriggerWorkflows: boolean;
    /** Identifiers configured for the org */
    orgIdentifiers: Identifier[];
    /** allowed identifiers names */
    allowedIdentifierNames: string[];
    /** Identifier columns on the CSV file */
    identifierColumns: string[];
    /** Columns to ignore in the CSV file */
    columnsToIgnore: string[];
    /** The interval to log upload progress */
    identifierDownloadLogInterval: number;
    /** Concurrency for downloading identifiers */
    downloadIdentifierConcurrency: number;
    /** on progress callback */
    onProgress?: (info: PreferenceUploadProgress) => void;
    /** When true, throw instead of prompting (for worker processes) */
    nonInteractive?: boolean;
  },
  schemaState: PersistedState<typeof FileFormatState>,
): Promise<{
  /** Pending saf updates */
  pendingSafeUpdates: PendingSafePreferenceUpdates;
  /** Pending conflict updates */
  pendingConflictUpdates: PendingWithConflictPreferenceUpdates;
  /** Skipped updates */
  skippedUpdates: SkippedPreferenceUpdates;
}> {
  const t0 = new Date().getTime();

  await parsePreferenceFileFormatFromCsv(rawPreferences, schemaState, {
    nonInteractive,
  });

  const result = await parsePreferenceIdentifiersFromCsv(rawPreferences, {
    schemaState,
    orgIdentifiers,
    allowedIdentifierNames,
    identifierColumns,
    nonInteractive,
  });
  const { preferences } = result;

  await parsePreferenceAndPurposeValuesFromCsv(preferences, schemaState, {
    preferenceTopics,
    purposeSlugs,
    forceTriggerWorkflows,
    columnsToIgnore,
    nonInteractive,
  });

  const currentColumnToIdentifierMap = schemaState.getValue('columnToIdentifier');
  const currentColumnToPurposeName = schemaState.getValue('columnToPurposeName');
  const identifiers = preferences.flatMap((pref) =>
    getUniquePreferenceIdentifierNamesFromRow({
      row: pref,
      columnToIdentifier: currentColumnToIdentifierMap,
    }),
  );
  const uniqueIdentifiersForLookup = uniqBy(
    identifiers.map(({ name, value }) => ({ name, value })),
    ({ name, value }) => `${name}\0${value}`,
  );

  const existingConsentRecords = skipExistingRecordCheck
    ? []
    : await getPreferencesForIdentifiers(sombra, {
        identifiers: uniqueIdentifiersForLookup,
        partitionKey,
        logInterval: identifierDownloadLogInterval,
        concurrency: downloadIdentifierConcurrency,
        logger,
        onProgress: onProgress
          ? (completed, total) =>
              onProgress({
                successDelta: 0,
                successTotal: completed,
                fileTotal: total,
              })
          : undefined,
      });

  const uniqueIdentifiers = Object.values(currentColumnToIdentifierMap)
    .filter((x) => x.isUniqueOnPreferenceStore)
    .map((x) => x.name);
  const consentRecordByUniqueIdentifiers = uniqueIdentifiers.reduce(
    (acc, identifier) => {
      const recordsWithIdentifier = existingConsentRecords.filter((record) =>
        (record.identifiers || []).some((id) => id.name === identifier && id.value),
      );
      acc[identifier] = keyBy(
        recordsWithIdentifier,
        (record) => (record.identifiers || []).find((id) => id.name === identifier)?.value || '',
      );
      return acc;
    },
    {} as Record<string, Record<string, PreferenceQueryResponseItem>>,
  );

  const pendingConflictUpdates: RequestUploadReceipts['pendingConflictUpdates'] = {};
  const pendingSafeUpdates: Record<string, Record<string, string>> = {};
  const skippedUpdates: RequestUploadReceipts['skippedUpdates'] = {};

  const seenAlready: Record<string, ObjByString> = {};
  logger.log(
    colors.green(
      `Processing ${preferences.length} preferences with ${
        Object.keys(currentColumnToIdentifierMap).length
      } identifiers and ${Object.keys(currentColumnToPurposeName).length} purposes.`,
    ),
  );
  preferences.forEach((pref, ind) => {
    const uniqueIdentifiersForRow = getUniquePreferenceIdentifierNamesFromRow({
      row: pref,
      columnToIdentifier: currentColumnToIdentifierMap,
    });

    const pendingUpdates = getPreferenceUpdatesFromRow({
      row: pref,
      columnToPurposeName: currentColumnToPurposeName,
      preferenceTopics,
      purposeSlugs,
    });

    const primaryKeyMetadata = uniqueIdentifiersForRow[0];
    const currentConsentRecord =
      consentRecordByUniqueIdentifiers[primaryKeyMetadata.name][primaryKeyMetadata.value];
    let primaryKey = primaryKeyMetadata.value;
    if (seenAlready[primaryKey]) {
      if (!Object.entries(pref).every(([key, value]) => seenAlready[primaryKey][key] === value)) {
        const previous = seenAlready[primaryKey];
        const diffs = Object.entries(pref)
          .filter(([key, value]) => previous[key] !== value)
          .map(([key]) => key)
          .join(', ');
        logger.warn(
          colors.yellow(`Duplicate primary key "${primaryKey}" at index ${ind}. Diff: ${diffs}`),
        );
        primaryKey = `${primaryKey}___${ind}`;
      } else {
        skippedUpdates[`${primaryKey}___${ind}`] = pref;
        logger.warn(
          colors.yellow(
            `Duplicate primary key found: "${primaryKey}" at index: "${ind}" but rows are identical.`,
          ),
        );
        return;
      }
    }
    seenAlready[primaryKey] = pref;

    if (forceTriggerWorkflows && !currentConsentRecord) {
      throw new Error(
        `No existing consent record found for user with ids: ${uniqueIdentifiersForRow
          .map((x) => x.value)
          .join(', ')}.
        When 'forceTriggerWorkflows' is set all the user identifiers should contain a consent record`,
      );
    }
    if (
      currentConsentRecord &&
      checkIfPendingPreferenceUpdatesAreNoOp({
        currentConsentRecord,
        pendingUpdates,
        preferenceTopics,
      }) &&
      !forceTriggerWorkflows
    ) {
      skippedUpdates[primaryKey] = pref;
      return;
    }

    if (
      currentConsentRecord &&
      checkIfPendingPreferenceUpdatesCauseConflict({
        currentConsentRecord,
        pendingUpdates,
        preferenceTopics,
      })
    ) {
      pendingConflictUpdates[primaryKey] = {
        row: pref,
        record: currentConsentRecord,
      };
      return;
    }

    pendingSafeUpdates[primaryKey] = pref;
  });

  const t1 = new Date().getTime();
  logger.info(colors.green(`Successfully pre-processed file: "${file}" in ${(t1 - t0) / 1000}s`));

  return {
    pendingSafeUpdates,
    pendingConflictUpdates,
    skippedUpdates,
  };
}
