import type { PersistedState } from '@transcend-io/persisted-state';
import {
  FileFormatState,
  NONE_PREFERENCE_MAP,
  normalizeIsoTimestampToUtc,
} from '@transcend-io/preference-upload-core';
import colors from 'colors';
import inquirer from 'inquirer';
import { uniq, difference } from 'lodash-es';

import { logger } from '../../../logger.js';

/**
 * Parse timestamps and other file format mapping from a CSV list of preferences
 *
 * When timestamp is requested, this script
 * ensures that all rows have a valid timestamp.
 *
 * Error is throw if timestamp is missing
 *
 * @param preferences - List of preferences
 * @param currentState - The current file metadata state for parsing this list
 * @param options - Options
 * @returns The updated file metadata state
 */
export async function parsePreferenceFileFormatFromCsv(
  preferences: Record<string, string>[],
  currentState: PersistedState<typeof FileFormatState>,
  {
    nonInteractive = false,
  }: {
    /** When true, throw instead of prompting */ nonInteractive?: boolean;
  } = {},
): Promise<PersistedState<typeof FileFormatState>> {
  // Determine columns to map
  const columnNames = uniq(preferences.map((x) => Object.keys(x)).flat());

  // Determine the columns that could potentially be used for timestamp
  const remainingColumnsForTimestamp = difference(columnNames, [
    ...Object.keys(currentState.getValue('columnToIdentifier')),
    ...Object.keys(currentState.getValue('columnToPurposeName')),
  ]);

  // Determine the timestamp column to work off of
  if (!currentState.getValue('timestampColumn')) {
    if (nonInteractive) {
      throw new Error(
        'No timestamp column configured. ' +
          "Run 'transcend consent configure-preference-upload' to set it.",
      );
    }

    const { timestampName } = await inquirer.prompt<{
      /** timestamp name */
      timestampName: string;
    }>([
      {
        name: 'timestampName',
        message: 'Choose the column that will be used as the timestamp of last preference update',
        type: 'list',
        default:
          remainingColumnsForTimestamp.find((col) => col.toLowerCase().includes('date')) ||
          remainingColumnsForTimestamp.find((col) => col.toLowerCase().includes('time')) ||
          remainingColumnsForTimestamp[0],
        choices: [...remainingColumnsForTimestamp, NONE_PREFERENCE_MAP],
      },
    ]);

    currentState.setValue(timestampName, 'timestampColumn');
  }
  logger.info(
    colors.magenta(`Using timestamp column "${currentState.getValue('timestampColumn')}"`),
  );

  // Validate that all rows have valid timestamp
  if (currentState.getValue('timestampColumn') !== NONE_PREFERENCE_MAP) {
    const timestampColumn = currentState.getValue('timestampColumn')!;
    const invalidTimestampRowIndexes = preferences.flatMap((pref, ind) => {
      const raw = pref[timestampColumn]?.trim() ?? '';
      if (!raw) {
        return [ind];
      }
      if (normalizeIsoTimestampToUtc(raw) === undefined) {
        return [ind];
      }
      return [];
    });
    if (invalidTimestampRowIndexes.length > 0) {
      throw new Error(
        `The timestamp column "${timestampColumn}" is missing or invalid for the following rows: ${invalidTimestampRowIndexes.join(', ')}`,
      );
    }
    logger.info(
      colors.magenta(
        `The timestamp column "${currentState.getValue('timestampColumn')}" is present for all row`,
      ),
    );
  }
  return currentState;
}
