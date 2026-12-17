import {
  ColumnIdentifierMap,
  ColumnMetadataMap,
  ColumnPurposeMap,
} from '@transcend-io/preference-upload-core';
import * as t from 'io-ts';

/**
 * Saved config for a managed preference import.
 *
 * This is the same mapping shape the CLI keeps in `FileFormatState`, plus the
 * import level options. The main app keeps an identical codec on its side, so
 * a config saved in one place decodes in the other.
 */
export const PreferenceImportConfig = t.intersection([
  t.type({
    /** Preference store partition the import writes to */
    partition: t.string,
    /** Maps each CSV column to the identifier it represents (e.g. email, userId) */
    columnToIdentifier: ColumnIdentifierMap,
    /** Maps each CSV column to its purpose/preference definition in Transcend */
    columnToPurposeName: ColumnPurposeMap,
    /** Whether workflow triggers are skipped for imported rows. Always set explicitly. */
    skipWorkflowTriggers: t.boolean,
  }),
  t.partial({
    /** CSV column whose values contain the consent timestamp */
    timestampColumn: t.string,
    /** Maps CSV columns to metadata keys stored alongside the preference record */
    columnToMetadata: ColumnMetadataMap,
    /** CSV columns that should be skipped during upload */
    columnsToIgnore: t.array(t.string),
    /** CSV column whose values are the record locale (e.g. en-US) */
    localeColumn: t.string,
    /** CSV column whose values are the record birth date */
    birthDateColumn: t.string,
    /** Whether workflows fire even when the imported values change nothing */
    forceTriggerWorkflows: t.boolean,
    /** Name of the source system that produced the file */
    sourceSystem: t.string,
    /** Whether an existing record is merged instead of overwritten on conflict */
    mergeRecordsOnConflict: t.boolean,
  }),
]);

/** Override type */
export type PreferenceImportConfig = t.TypeOf<typeof PreferenceImportConfig>;

/**
 * Decode an unknown value into a preference import config.
 *
 * @param value - The value to decode
 * @returns The decoded config, or the list of codec errors
 */
export function decodePreferenceImportConfig(
  value: unknown,
): { success: true; data: PreferenceImportConfig } | { success: false; errors: string[] } {
  const result = PreferenceImportConfig.decode(value);
  if (result._tag === 'Right') {
    return { success: true, data: result.right };
  }
  return {
    success: false,
    errors: result.left.map((issue) => {
      const path = issue.context
        .map((context) => context.key)
        .filter((key) => key !== '')
        .join('.');
      const detail = issue.message ?? 'Invalid value';
      return path ? `${path}: ${detail}` : detail;
    }),
  };
}
