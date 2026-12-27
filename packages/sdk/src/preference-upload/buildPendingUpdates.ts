import {
  assertSingleSelectOptionValues,
  assertValidPurposeAndPreferenceSlugs,
  mapPreferenceRowToUpdate,
  NONE_PREFERENCE_MAP,
  type ColumnIdentifierMap,
  type ColumnMetadataMap,
  type ColumnPurposeMap,
  type PendingSafePreferenceUpdates,
  type PendingWithConflictPreferenceUpdates,
  type PreferenceImportConfig,
  type PreferenceTopic,
  type PreferenceTopicLike,
} from '@transcend-io/preference-upload-core';
import { MAX_SOURCE_SYSTEM_LENGTH, type PreferenceUpdateItem } from '@transcend-io/privacy-types';

import type { FormattedAttribute } from '../dsr-automation/formatAttributeValues.js';
import type { Purpose } from '../preference-management/fetchAllPurposes.js';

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

/**
 * Convert parsed CSV rows into a map of PreferenceUpdateItem payloads.
 *
 * This function is pure (no IO, logging or state writes). Row mapping
 * follows the shared strict rules in the core package: cells trim
 * before mapping, conflicting values throw, a row with no identifiers
 * throws, and timestamps must be ISO dates. The purpose slug, topic
 * existence, and single-select option checks the old implementation
 * made run through the shared core helpers, since this entry point has
 * no separate validation step. Mapping errors are rethrown with the
 * row's position (header is row 1) and no identifier values.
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
  assertValidPurposeAndPreferenceSlugs({
    columnToPurposeName,
    purposeSlugs,
    preferenceTopics,
  });

  const config: PreferenceImportConfig = {
    partition,
    columnToIdentifier,
    columnToPurposeName,
    skipWorkflowTriggers,
    ...(columnToMetadata ? { columnToMetadata } : {}),
    ...(localeColumn ? { localeColumn } : {}),
    ...(birthDateColumn ? { birthDateColumn } : {}),
    ...(sourceSystem ? { sourceSystem } : {}),
    ...(mergeRecordsOnConflict !== undefined ? { mergeRecordsOnConflict } : {}),
    ...(timestampColumn && timestampColumn !== NONE_PREFERENCE_MAP ? { timestampColumn } : {}),
  };
  const topicLikes: PreferenceTopicLike[] = preferenceTopics.map((topic) => ({
    purpose: topic.purpose.trackingType,
    slug: topic.slug,
    type: topic.type,
  }));
  const importCreatedAt = new Date().toISOString();
  const out: Record<string, PreferenceUpdateItem> = {};

  const mergedEntries = Object.entries(merged);
  for (let rowIndex = 0; rowIndex < mergedEntries.length; rowIndex++) {
    const [userId, row] = mergedEntries[rowIndex]!;
    try {
      const item = mapPreferenceRowToUpdate({
        row,
        config,
        importCreatedAt,
        preferenceTopics: topicLikes,
      });

      const purposesList = item.purposes ?? [];
      // The shared mapper does not check option slug membership. Keep the
      // long-standing check for single-select values at this entry point.
      assertSingleSelectOptionValues({
        purposes: purposesList,
        preferenceTopics,
      });

      out[userId] = {
        ...item,
        purposes: purposesList.map((purposeEntry) => ({
          ...purposeEntry,
          workflowSettings: {
            attributes: workflowAttrs,
            isSilent,
            skipWorkflowTrigger: skipWorkflowTriggers,
            ...(forceTriggerWorkflows ? { forceTriggerWorkflow: forceTriggerWorkflows } : {}),
          },
        })),
      };
    } catch (error) {
      // Row numbers match the validator: the header is row 1 and the first
      // data row is row 2. The merged key is an identifier value, so it
      // stays out of the message.
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Invalid preference data on row ${rowIndex + 2}: ${message}`, {
        cause: error,
      });
    }
  }

  return out;
}
