import { MAX_SOURCE_SYSTEM_LENGTH, type PreferenceUpdateItem } from '@transcend-io/privacy-types';

import type { FormattedAttribute } from '../dsr-automation/formatAttributeValues.js';
import type {
  ColumnIdentifierMap,
  ColumnMetadataMap,
  ColumnPurposeMap,
  PendingSafePreferenceUpdates,
  PendingWithConflictPreferenceUpdates,
} from '../preference-management/codecs.js';
import type { PreferenceTopic } from '../preference-management/fetchAllPreferenceTopics.js';
import type { Purpose } from '../preference-management/fetchAllPurposes.js';
import {
  getPreferenceIdentifiersFromRow,
  NONE_PREFERENCE_MAP,
} from '../preference-management/getPreferenceIdentifiersFromRow.js';
import { getPreferenceMetadataFromRow } from '../preference-management/getPreferenceMetadataFromRow.js';
import { getPreferenceUpdatesFromRow } from '../preference-management/getPreferenceUpdatesFromRow.js';

export interface BuildPendingParams {
  /** Safe updates keyed by user/primaryKey */
  safe: PendingSafePreferenceUpdates;
  /** Conflict updates keyed by user/primaryKey (value.row contains row data) */
  conflicts: PendingWithConflictPreferenceUpdates;
  /** Only upload safe updates (ignore conflicts entirely) */
  skipConflictUpdates: boolean;
  /** Name of the column to use as the preference timestamp (if available) */
  timestampColumn?: string;
  /** CSV column -> purpose/preference mapping */
  columnToPurposeName: ColumnPurposeMap;
  /** CSV column -> identifier mapping */
  columnToIdentifier: ColumnIdentifierMap;
  /** CSV column -> metadata key mapping (optional) */
  columnToMetadata?: ColumnMetadataMap;
  /** Full set of preference topics for resolving row -> preference values */
  preferenceTopics: PreferenceTopic[];
  /** Full set of purposes for resolving slugs/trackingTypes */
  purposes: Purpose[];
  /** Partition to attribute to every record */
  partition: string;
  /** Static attributes injected into workflow settings */
  workflowAttrs: FormattedAttribute[];
  /** If true, downstream should avoid user-visible notifications */
  isSilent: boolean;
  /** If true, skip triggering workflows downstream */
  skipWorkflowTriggers: boolean;
  /** If true, force trigger workflows even if preferences haven't changed */
  forceTriggerWorkflows: boolean;
  /** CSV column whose values are the record locale (e.g. en-US) */
  localeColumn?: string;
  /** CSV column whose values are the record birth date */
  birthDateColumn?: string;
  /** Label stamped as `sourceSystem` on every purpose entry. Omit to let the server default apply. */
  sourceSystem?: string;
  /** Whether to merge records when an identifier matches an existing record. Omit for the server default (true). */
  mergeRecordsOnConflict?: boolean;
}

function validateBirthDate(value: string): string {
  const fullDate = /^(\d{4})-(0[1-9]|1[0-2])-(\d{2})$/.exec(value);
  const day = fullDate ? Number(fullDate[3]) : undefined;
  const isValid =
    (fullDate !== null && day !== undefined && day >= 1 && day <= 31) ||
    /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ||
    /^(0[1-9]|1[0-2])-\d{4}$/.test(value);
  if (!isValid) {
    throw new Error(`Invalid birthDate "${value}". Expected YYYY-MM-DD, YYYY-MM, or MM-YYYY.`);
  }
  return value;
}

/**
 * Convert parsed CSV rows into a map of PreferenceUpdateItem payloads.
 *
 * This function is pure (no IO, logging or state writes).
 *
 * @param params - Transformation inputs
 * @returns Map of primaryKey -> PreferenceUpdateItem
 */
export function buildPendingUpdates(
  params: BuildPendingParams,
): Record<string, PreferenceUpdateItem> {
  const {
    safe,
    conflicts,
    skipConflictUpdates,
    timestampColumn,
    columnToPurposeName,
    columnToIdentifier,
    columnToMetadata,
    preferenceTopics,
    purposes,
    partition,
    workflowAttrs,
    isSilent,
    skipWorkflowTriggers,
    forceTriggerWorkflows,
    localeColumn,
    birthDateColumn,
    sourceSystem,
    mergeRecordsOnConflict,
  } = params;

  if (sourceSystem && sourceSystem.length > MAX_SOURCE_SYSTEM_LENGTH) {
    throw new Error(
      `sourceSystem exceeds the maximum length of ${MAX_SOURCE_SYSTEM_LENGTH} characters.`,
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const merged: Record<string, any> = skipConflictUpdates
    ? { ...safe }
    : {
        ...safe,
        ...Object.fromEntries(Object.entries(conflicts).map(([id, v]) => [id, v.row])),
      };

  const purposeSlugs = purposes.map((x) => x.trackingType);
  const out: Record<string, PreferenceUpdateItem> = {};

  for (const [userId, row] of Object.entries(merged)) {
    const ts =
      timestampColumn === NONE_PREFERENCE_MAP || !timestampColumn
        ? new Date()
        : new Date(row[timestampColumn]);

    const updates = getPreferenceUpdatesFromRow({
      row,
      columnToPurposeName,
      preferenceTopics,
      purposeSlugs,
    });

    const identifiers = getPreferenceIdentifiersFromRow({
      row,
      columnToIdentifier,
    });

    const metadata = columnToMetadata
      ? getPreferenceMetadataFromRow({ row, columnToMetadata })
      : undefined;

    const locale = localeColumn ? row[localeColumn]?.trim() : undefined;
    const birthDateValue = birthDateColumn ? row[birthDateColumn]?.trim() : undefined;
    const birthDate = birthDateValue ? validateBirthDate(birthDateValue) : undefined;

    out[userId] = {
      identifiers,
      partition,
      timestamp: ts.toISOString(),
      purposes: Object.entries(updates).map(([purpose, value]) => ({
        ...value,
        purpose,
        ...(sourceSystem ? { sourceSystem } : {}),
        workflowSettings: {
          attributes: workflowAttrs,
          isSilent,
          skipWorkflowTrigger: skipWorkflowTriggers,
          ...(forceTriggerWorkflows ? { forceTriggerWorkflow: forceTriggerWorkflows } : {}),
        },
      })),
      ...(metadata && metadata.length > 0 ? { metadata } : {}),
      ...(locale ? { locale } : {}),
      ...(birthDate ? { birthDate } : {}),
      ...(mergeRecordsOnConflict !== undefined ? { options: { mergeRecordsOnConflict } } : {}),
    };
  }

  return out;
}
