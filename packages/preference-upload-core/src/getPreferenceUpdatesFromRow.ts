import { PreferenceStorePurposeResponse } from '@transcend-io/privacy-types';

import { PurposeRowMapping } from './codecs.js';
import {
  assertSingleSelectOptionValues,
  assertValidPurposeAndPreferenceSlugs,
  mapPurposesFromRow,
} from './mapPreferenceRowToUpdate.js';
import type { PreferenceTopic } from './types.js';

/**
 * Parse an arbitrary object to the Transcend PUT /v1/preference update shape
 * by using a mapping of column names to purpose/preference slugs.
 *
 * `columnToPurposeName` looks like:
 * {
 *   'my_purpose': { purpose: 'Marketing', preference: null, valueMapping: { 'true': true, 'false': false } },
 *   'has_topic_1': { purpose: 'Marketing', preference: 'BooleanPreference1', valueMapping: { 'true': true, 'false': false } },
 *   'has_topic_2': { purpose: 'Marketing', preference: 'SingleSelectPreference', valueMapping: { 'Option 1': 'Value1', 'Option 2': 'Value2' } }
 * }
 *
 * `row` looks like:
 * {
 *  'my_purpose': 'true',
 *  'has_topic_1': 'true',
 *  'has_topic_2': 'Option 1'
 * }
 *
 * Cell resolution follows the shared strict rules in
 * `mapPurposesFromRow`: cells trim before mapping, a null mapping or a
 * null-like cell omits the column, unmapped non-empty values throw, and
 * conflicting values for one purpose or topic throw instead of letting
 * the last column win. Every purpose touched must end up with an
 * `enabled` value, or this throws.
 *
 * This legacy entry point keeps the checks the shared mapper does not
 * do: the purpose slug must be in `purposeSlugs`, the preference topic
 * must exist for the purpose, and single-select values must be known
 * option slugs. New callers should prefer `mapPreferenceRowToUpdate`
 * with a `PreferenceImportConfig`.
 *
 * @param options - Options
 * @returns The parsed row
 */
export function getPreferenceUpdatesFromRow({
  row,
  columnToPurposeName,
  purposeSlugs,
  preferenceTopics,
}: {
  /** Row to parse */
  row: Record<string, string>;
  /** Mapping from column name to parser config */
  columnToPurposeName: Record<string, PurposeRowMapping>;
  /** The set of allowed purpose slugs */
  purposeSlugs: string[];
  /** The preference topics */
  preferenceTopics: PreferenceTopic[];
}): {
  [k in string]: Omit<PreferenceStorePurposeResponse, 'purpose'>;
} {
  assertValidPurposeAndPreferenceSlugs({
    columnToPurposeName,
    purposeSlugs,
    preferenceTopics,
  });

  const topicTypeByPreference = new Map<string, string>();
  for (const topic of preferenceTopics) {
    const key = `${topic.purpose.trackingType}\u0000${topic.slug}`;
    if (!topicTypeByPreference.has(key)) {
      topicTypeByPreference.set(key, topic.type);
    }
  }

  // This entry point never learned which columns carry identifiers, so
  // no column is skipped as identifier-only here. Callers that know
  // should use mapPreferenceRowToUpdate, which skips them.
  const mapped = mapPurposesFromRow({
    row,
    columnToPurposeName,
    identifierColumns: new Set<string>(),
    topicTypeByPreference,
  });

  // The shared mapper does not check option slug membership. Keep the
  // long-standing check for single-select values at this entry point.
  assertSingleSelectOptionValues({
    purposes: [...mapped.entries()].map(([purpose, value]) => ({
      purpose,
      preferences: value.preferences,
    })),
    preferenceTopics,
  });

  return Object.fromEntries(
    [...mapped.entries()].map(([purpose, value]) => [
      purpose,
      {
        enabled: value.enabled!,
        ...(value.preferences.length > 0 ? { preferences: value.preferences } : {}),
      },
    ]),
  );
}
