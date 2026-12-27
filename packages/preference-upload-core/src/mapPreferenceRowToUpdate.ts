/*
 * Upstream of the Sombra customer ingress copy in transcend-io/main
 * (backend-support/sombra-customer-ingress/src/preferenceImport). That copy
 * diverged from the SDK implementation with stricter rules: trimmed cells,
 * conflict throws, identifier columns skipped as purposes, and no row text
 * in error messages. This file is the shared implementation now. Keep its
 * behavior in sync with validatePreferenceCsvRows.ts in this package.
 */
import {
  PreferenceTopicType,
  type Preference,
  type PreferenceStoreIdentifier,
  type PreferenceUpdateItem,
} from '@transcend-io/privacy-types';

import { ResolvedPreferenceCellKind } from './enums.js';
import {
  isValidPreferenceImportBirthDate,
  normalizeIsoTimestampToUtc,
} from './normalizePreferenceImportDates.js';
import type { PreferenceImportConfig } from './preferenceImportConfig.js';
import {
  getValueMappingValue,
  looksNull,
  resolvePreferenceCell,
  type PreferenceTopicLike,
} from './resolvePreferenceCell.js';

/** Purpose value built from one CSV row before record assembly. */
export interface MappedPurpose {
  /** Whether the purpose is enabled. Absent until a purpose-level column sets it. */
  enabled?: boolean;
  /** Preference choices mapped from preference columns */
  preferences: Preference[];
}

/**
 * Check that every purpose slug in the column mapping is known and every
 * mapped preference topic exists for its purpose. Callers that map rows
 * without a separate validation step run this once before mapping.
 *
 * @param options - Options
 */
export function assertValidPurposeAndPreferenceSlugs({
  /** Mapping from column name to purpose/preference slugs */
  columnToPurposeName,
  /** The set of allowed purpose slugs */
  purposeSlugs,
  /** The loaded preference topics */
  preferenceTopics,
}: {
  /** Mapping from column name to purpose/preference slugs */
  columnToPurposeName: Record<string, { purpose: string; preference: string | null }>;
  /** The set of allowed purpose slugs */
  purposeSlugs: readonly string[];
  /** The loaded preference topics */
  preferenceTopics: readonly { slug: string; purpose: { trackingType: string } }[];
}): void {
  for (const { purpose, preference } of Object.values(columnToPurposeName)) {
    if (!purposeSlugs.includes(purpose)) {
      throw new Error(`Invalid purpose slug: ${purpose}, expected: ${purposeSlugs.join(', ')}`);
    }
    if (preference !== null) {
      const preferenceTopic = preferenceTopics.find(
        (x) => x.slug === preference && x.purpose.trackingType === purpose,
      );
      if (!preferenceTopic) {
        const allowedTopics = preferenceTopics
          .filter((x) => x.purpose.trackingType === purpose)
          .map((x) => x.slug);
        throw new Error(
          `Invalid preference slug: ${preference} for purpose: ${purpose}. ` +
            `Allowed preference slugs for purpose are: ${allowedTopics.join(',')}`,
        );
      }
    }
  }
}

/**
 * Check that every single-select preference value in mapped purposes is a
 * known option slug for its topic. The shared mapper does not check option
 * membership, so entry points without a validation step run this after
 * mapping.
 *
 * @param options - Options
 */
export function assertSingleSelectOptionValues({
  /** Mapped purpose entries to check */
  purposes,
  /** The loaded preference topics */
  preferenceTopics,
}: {
  /** Mapped purpose entries to check */
  purposes: readonly {
    /** Purpose slug */
    purpose: string;
    /** Mapped preference choices for the purpose */
    preferences?:
      | readonly {
          /** Preference topic slug */
          topic: string;
          /** Mapped choice */
          choice: { selectValue?: string | null };
        }[]
      | null;
  }[];
  /** The loaded preference topics */
  preferenceTopics: readonly {
    /** Preference topic slug */
    slug: string;
    /** Owning purpose */
    purpose: { trackingType: string };
    /** Topic type */
    type: string;
    /** Known option values for select topics */
    preferenceOptionValues: readonly { slug: string }[];
  }[];
}): void {
  for (const purposeEntry of purposes) {
    for (const preferenceEntry of purposeEntry.preferences ?? []) {
      const { selectValue } = preferenceEntry.choice;
      if (selectValue === undefined || selectValue === null) {
        continue;
      }
      const topic = preferenceTopics.find(
        (x) => x.slug === preferenceEntry.topic && x.purpose.trackingType === purposeEntry.purpose,
      );
      if (topic?.type !== PreferenceTopicType.Select) {
        continue;
      }
      const optionSlugs = topic.preferenceOptionValues.map(({ slug }) => slug);
      if (!optionSlugs.includes(selectValue)) {
        throw new Error(
          `Invalid value for select preference: ${preferenceEntry.topic}, expected one of: ` +
            `${optionSlugs.join(', ')}, got: ${selectValue}`,
        );
      }
    }
  }
}

/**
 * Extract preference store identifiers from a CSV row, trimmed, skipping
 * blank and null-like cells.
 *
 * @returns Identifiers for the preference store API, email first
 */
export function extractIdentifiersFromRow(
  /** The current row from the CSV part */
  row: Record<string, string>,
  /** Column to identifier mapping from the config */
  columnToIdentifier: PreferenceImportConfig['columnToIdentifier'],
): PreferenceStoreIdentifier[] {
  const identifiers = Object.entries(columnToIdentifier).flatMap(([column, identifierMapping]) => {
    const value = (row[column] ?? '').trim();
    return looksNull(value) ? [] : [{ name: identifierMapping.name, value }];
  });
  return identifiers.sort(
    (a, b) =>
      (a.name === 'email' ? -1 : 0) - (b.name === 'email' ? -1 : 0) ||
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}

/**
 * Extract metadata values from a CSV row.
 *
 * @returns Metadata key-value pairs, skipping empty and null-like cells.
 *   Values are stored trimmed.
 */
export function extractMetadataFromRow(
  /** The current row from the CSV part */
  row: Record<string, string>,
  /** Column to metadata mapping from the config */
  columnToMetadata: NonNullable<PreferenceImportConfig['columnToMetadata']>,
): { key: string; value: string }[] {
  return Object.entries(columnToMetadata)
    .map(([columnName, { key }]) => {
      const value = (row[columnName] ?? '').trim();
      if (looksNull(value)) {
        return null;
      }
      return { key, value };
    })
    .filter((entry): entry is { key: string; value: string } => entry !== null);
}

/**
 * Whether two preference choices are identical. Select value lists
 * compare without order, since column order must not decide equality.
 *
 * @returns True when both choices carry the same value
 */
function preferenceChoicesEqual(
  /** First choice to compare */
  first: Preference['choice'],
  /** Second choice to compare */
  second: Preference['choice'],
): boolean {
  if (first.booleanValue !== undefined || second.booleanValue !== undefined) {
    return first.booleanValue === second.booleanValue;
  }
  if (first.selectValue !== undefined || second.selectValue !== undefined) {
    return first.selectValue === second.selectValue;
  }
  const firstValues = [...(first.selectValues ?? [])].sort((a, b) => a.localeCompare(b));
  const secondValues = [...(second.selectValues ?? [])].sort((a, b) => a.localeCompare(b));
  return (
    firstValues.length === secondValues.length &&
    firstValues.every((value, index) => value === secondValues[index])
  );
}

/**
 * Map one row's purpose and preference columns to purpose entries.
 * A mapped value of null, a null-like cell, or an empty cell with no
 * mapping omits the column. An unmapped non-empty value throws. Null-like
 * cells match the validator, which never flags them as issues, so a row
 * the upload summary accepted must not fail here. The choice kind comes
 * from the loaded topic type: boolean mappings become booleanValue,
 * direct string mappings become selectValue (selectValues on multi-select
 * topics), and a comma cell whose every token maps to a string becomes
 * selectValues. Option slug membership is not checked here. The
 * validator checks slugs up front, and callers that map without
 * validating (like the legacy `getPreferenceUpdatesFromRow` adapter)
 * add their own check.
 *
 * @returns Purpose slug to mapped purpose value
 */
export function mapPurposesFromRow({
  /** The current row from the CSV part */
  row,
  /** Column to purpose mapping from the config */
  columnToPurposeName,
  /** Columns that carry identifiers only and never map as purposes */
  identifierColumns,
  /** Purpose and preference slug to topic type, from the loaded topics */
  topicTypeByPreference,
}: {
  /** The current row from the CSV part */
  row: Record<string, string>;
  /** Column to purpose mapping from the config */
  columnToPurposeName: PreferenceImportConfig['columnToPurposeName'];
  /** Columns that carry identifiers only and never map as purposes */
  identifierColumns: ReadonlySet<string>;
  /** Purpose and preference slug to topic type, from the loaded topics */
  topicTypeByPreference: ReadonlyMap<string, string>;
}): Map<string, MappedPurpose> {
  const result = new Map<string, MappedPurpose>();

  for (const [columnName, mapping] of Object.entries(columnToPurposeName)) {
    // Identifier columns carry identifiers only. The validator skips them
    // as purposes too, and mapping one here would leak its text in errors.
    if (identifierColumns.has(columnName)) {
      continue;
    }
    const { purpose, preference, valueMapping } = mapping;
    const rawValue = row[columnName] ?? '';
    const trimmedValue = rawValue.trim();

    if (preference === null) {
      const mappedValue = getValueMappingValue(valueMapping, trimmedValue);
      if (mappedValue === null) {
        continue;
      }
      if (mappedValue === undefined) {
        if (looksNull(trimmedValue)) {
          continue;
        }
        throw new Error(
          `No preference mapping found in column "${columnName}" (purpose=${purpose})`,
        );
      }
      if (typeof mappedValue !== 'boolean') {
        throw new TypeError(
          `Invalid value for purpose "${purpose}" in column "${columnName}": expected a boolean mapping.`,
        );
      }
      const existing = result.get(purpose) ?? { preferences: [] };
      // Two columns disagreeing on enabled fail the row. The legacy SDK
      // implementation let the last column win, which can silently flip a
      // rejection to an opt-in.
      if (existing.enabled !== undefined && existing.enabled !== mappedValue) {
        throw new TypeError(
          `Conflicting enabled values for purpose "${purpose}" in column "${columnName}".`,
        );
      }
      existing.enabled = mappedValue;
      result.set(purpose, existing);
      continue;
    }

    const resolved = resolvePreferenceCell({ rawValue, valueMapping });
    if (resolved.kind === ResolvedPreferenceCellKind.Omit) {
      continue;
    }
    if (resolved.kind === ResolvedPreferenceCellKind.Unmapped) {
      throw new Error(
        `No preference mapping found in column "${columnName}" (purpose=${purpose}, preference=${preference})`,
      );
    }
    const topicKey = `${purpose}\u0000${preference}`;
    const topicType = topicTypeByPreference.get(topicKey);
    const isMultiSelectTopic = topicType === PreferenceTopicType.MultiSelect;
    const isKnownSingleSelectTopic = topicTypeByPreference.has(topicKey) && !isMultiSelectTopic;
    // A mapped value whose kind does not fit the loaded topic type throws,
    // matching the validator. Topics the caller did not load keep the
    // resolved kind, since there is no type to check against.
    if (
      topicType === PreferenceTopicType.Boolean &&
      resolved.kind !== ResolvedPreferenceCellKind.Boolean
    ) {
      throw new TypeError(
        `Invalid mapping for preference "${preference}" of purpose "${purpose}" in column "${columnName}": expected a boolean mapping.`,
      );
    }
    if (
      (topicType === PreferenceTopicType.Select || topicType === PreferenceTopicType.MultiSelect) &&
      resolved.kind === ResolvedPreferenceCellKind.Boolean
    ) {
      throw new TypeError(
        `Invalid mapping for preference "${preference}" of purpose "${purpose}" in column "${columnName}": expected a string mapping.`,
      );
    }
    let preferenceEntry: Preference | undefined;
    if (resolved.kind === ResolvedPreferenceCellKind.Boolean) {
      preferenceEntry = {
        topic: preference,
        choice: { booleanValue: resolved.value },
      };
    } else if (resolved.kind === ResolvedPreferenceCellKind.String) {
      if (resolved.value !== '') {
        preferenceEntry = {
          topic: preference,
          choice: isMultiSelectTopic
            ? { selectValues: [resolved.value] }
            : { selectValue: resolved.value },
        };
      }
    } else if (resolved.kind === ResolvedPreferenceCellKind.SelectValues) {
      const selectValues = [
        ...new Set(resolved.values.map((value) => value.trim()).filter((value) => value !== '')),
      ].sort((a, b) => a.localeCompare(b));
      if (isKnownSingleSelectTopic && selectValues.length > 1) {
        throw new TypeError(
          `Column "${columnName}" (purpose=${purpose}, preference=${preference}) maps to multiple values for a single-select topic.`,
        );
      }
      if (isKnownSingleSelectTopic && selectValues.length === 1) {
        preferenceEntry = {
          topic: preference,
          choice: { selectValue: selectValues[0]! },
        };
      } else if (selectValues.length > 0) {
        preferenceEntry = {
          topic: preference,
          choice: { selectValues },
        };
      }
    }
    // Only create the purpose entry when a choice survives, so a cell
    // whose mapped choices all trim to empty omits the purpose like a
    // null-like cell instead of failing the enabled check below. A
    // second column for the same topic merges on multi-select topics
    // and throws on conflicting values otherwise, since Preference
    // Management keeps only the last entry for a topic.
    if (preferenceEntry !== undefined) {
      const existing = result.get(purpose) ?? { preferences: [] };
      const existingEntry = existing.preferences.find((entry) => entry.topic === preference);
      if (existingEntry === undefined) {
        existing.preferences.push(preferenceEntry);
      } else if (
        isMultiSelectTopic &&
        existingEntry.choice.selectValues !== undefined &&
        existingEntry.choice.selectValues !== null &&
        preferenceEntry.choice.selectValues !== undefined &&
        preferenceEntry.choice.selectValues !== null
      ) {
        existingEntry.choice = {
          selectValues: [
            ...new Set([
              ...existingEntry.choice.selectValues,
              ...preferenceEntry.choice.selectValues,
            ]),
          ].sort((a, b) => a.localeCompare(b)),
        };
      } else if (!preferenceChoicesEqual(existingEntry.choice, preferenceEntry.choice)) {
        throw new TypeError(
          `Conflicting values for preference "${preference}" of purpose "${purpose}" in column "${columnName}".`,
        );
      }
      result.set(purpose, existing);
    }
  }

  for (const [purpose, mapped] of result) {
    if (typeof mapped.enabled !== 'boolean') {
      throw new TypeError(`No mapping provided for purpose.enabled=true/false value: ${purpose}`);
    }
  }
  return result;
}

/**
 * Validate a birth date cell. Accepts YYYY-MM-DD, YYYY-MM, or MM-YYYY.
 *
 * @returns The value when valid
 */
function validateBirthDate(
  /** The trimmed cell value */
  value: string,
): string {
  if (!isValidPreferenceImportBirthDate(value)) {
    throw new Error('Invalid birthDate value. Expected YYYY-MM-DD, YYYY-MM, or MM-YYYY.');
  }
  return value;
}

/**
 * Map one parsed CSV row to a preference update item using the import config.
 * Throws on unmapped values or invalid cells. Messages never carry the row.
 *
 * @returns The preference update item for this row
 */
export function mapPreferenceRowToUpdate({
  row,
  config,
  importCreatedAt,
  preferenceTopics,
}: {
  /** The CSV row to map */
  row: Record<string, string>;
  /** Import mapping config */
  config: PreferenceImportConfig;
  /** Import creation time, used when the row has no timestamp value */
  importCreatedAt: string;
  /** Preference topics loaded by the caller. Required, so multi-select topics always map to selectValues. */
  preferenceTopics: PreferenceTopicLike[];
}): PreferenceUpdateItem {
  if (config.timestampColumn !== undefined && !Object.hasOwn(row, config.timestampColumn)) {
    throw new TypeError(
      `Invalid timestamp in column "${config.timestampColumn}". Expected an ISO date.`,
    );
  }
  const timestampValue =
    config.timestampColumn !== undefined ? (row[config.timestampColumn] ?? '').trim() : '';
  // Blank or null-like timestamp cells fall back to the import creation
  // time instead of now.
  let timestamp = importCreatedAt;
  if (!looksNull(timestampValue)) {
    const normalizedTimestamp = normalizeIsoTimestampToUtc(timestampValue);
    if (normalizedTimestamp === undefined) {
      throw new TypeError(
        `Invalid timestamp in column "${config.timestampColumn}". Expected an ISO date.`,
      );
    }
    timestamp = normalizedTimestamp;
  }

  const topicTypeByPreference = new Map<string, string>();
  for (const topic of preferenceTopics) {
    const key = `${topic.purpose}\u0000${topic.slug}`;
    if (!topicTypeByPreference.has(key)) {
      topicTypeByPreference.set(key, topic.type);
    }
  }
  const updates = mapPurposesFromRow({
    row,
    columnToPurposeName: config.columnToPurposeName,
    identifierColumns: new Set(Object.keys(config.columnToIdentifier)),
    topicTypeByPreference,
  });
  const identifiers = extractIdentifiersFromRow(row, config.columnToIdentifier);
  // A row with no surviving identifiers fails here instead of emitting a
  // keyless update.
  if (identifiers.length === 0) {
    throw new TypeError(
      'Row has no preference store identifiers: every identifier cell is blank or null-like.',
    );
  }
  const metadata =
    config.columnToMetadata !== undefined
      ? extractMetadataFromRow(row, config.columnToMetadata)
      : [];
  const localeValue =
    config.localeColumn !== undefined ? (row[config.localeColumn] ?? '').trim() : '';
  const locale = looksNull(localeValue) ? undefined : localeValue;
  const birthDateValue =
    config.birthDateColumn !== undefined ? (row[config.birthDateColumn] ?? '').trim() : '';
  const birthDate = !looksNull(birthDateValue) ? validateBirthDate(birthDateValue) : undefined;

  return {
    identifiers,
    partition: config.partition,
    timestamp,
    purposes: [...updates.entries()].map(([purpose, value]) => ({
      purpose,
      enabled: value.enabled!,
      ...(value.preferences.length > 0 ? { preferences: value.preferences } : {}),
      ...(config.sourceSystem ? { sourceSystem: config.sourceSystem } : {}),
    })),
    ...(metadata.length > 0 ? { metadata } : {}),
    ...(locale ? { locale } : {}),
    ...(birthDate ? { birthDate } : {}),
    ...(config.mergeRecordsOnConflict !== undefined
      ? { options: { mergeRecordsOnConflict: config.mergeRecordsOnConflict } }
      : {}),
  };
}
