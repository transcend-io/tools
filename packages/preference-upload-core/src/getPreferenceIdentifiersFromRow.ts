import type { PreferenceStoreIdentifier } from '@transcend-io/privacy-types';

import type { FileFormatState } from './codecs.js';
import { extractIdentifiersFromRow } from './mapPreferenceRowToUpdate.js';

/**
 * Extract preference store identifiers from a CSV row based on the column-to-identifier mapping.
 * Values are trimmed, and blank or null-like cells are skipped.
 *
 * @param options - Options
 * @returns Array of identifiers for the preference store API
 */
export function getPreferenceIdentifiersFromRow({
  row,
  columnToIdentifier,
}: {
  /** The current row from CSV file */
  row: Record<string, string>;
  /** The current file metadata state */
  columnToIdentifier: FileFormatState['columnToIdentifier'];
}): PreferenceStoreIdentifier[] {
  return extractIdentifiersFromRow(row, columnToIdentifier);
}

/** Sentinel value indicating no timestamp/format column was selected */
export const NONE_PREFERENCE_MAP = '[NONE]';
