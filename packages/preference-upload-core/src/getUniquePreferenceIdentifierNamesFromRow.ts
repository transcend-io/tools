import type { FileFormatState, IdentifierMetadataForPreference } from './codecs.js';
import { looksNull } from './resolvePreferenceCell.js';

/**
 * Helper function to get unique identifier name present in a row
 *
 * @param options - Options
 * @param options.row - The current row from CSV file
 * @param options.columnToIdentifier - The column to identifier mapping metadata
 * @returns The unique identifier names present in the row. Values are
 *   trimmed, and blank or null-like cells are skipped, matching the
 *   identifier rules the mapper applies.
 */
export function getUniquePreferenceIdentifierNamesFromRow({
  row,
  columnToIdentifier,
}: {
  /** The current row from CSV file */
  row: Record<string, string>;
  /** The current file metadata state */
  columnToIdentifier: FileFormatState['columnToIdentifier'];
}): (IdentifierMetadataForPreference & {
  /** Column name */
  columnName: string;
  /** Value of the identifier in the row */
  value: string;
})[] {
  return Object.entries(columnToIdentifier)
    .sort(
      ([, a], [, b]) =>
        (a.name === 'email' ? -1 : 0) - (b.name === 'email' ? -1 : 0) ||
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
    )
    .map(([col, identifier]) => ({
      ...identifier,
      columnName: col,
      value: (row[col] ?? '').trim(),
    }))
    .filter(
      (entry) =>
        entry.value !== '' &&
        !looksNull(entry.value) &&
        columnToIdentifier[entry.columnName]!.isUniqueOnPreferenceStore,
    );
}
