import type { ColumnMetadataMap } from './codecs.js';
import { extractMetadataFromRow } from './mapPreferenceRowToUpdate.js';

/**
 * Extract metadata values from a CSV row based on the column-to-metadata mapping.
 * Values are trimmed, and blank or null-like cells are skipped.
 *
 * @param options - Options for extracting metadata
 * @returns Array of metadata key-value pairs for the preference store API
 */
export function getPreferenceMetadataFromRow({
  row,
  columnToMetadata,
}: {
  /** The CSV row as a record of column name to value */
  row: Record<string, string>;
  /** Mapping from CSV column name to metadata key */
  columnToMetadata: ColumnMetadataMap;
}): Array<{
  /** Metadata key name */ key: string;
  /** Metadata value from the CSV row */
  value: string;
}> {
  return extractMetadataFromRow(row, columnToMetadata);
}
