import { splitCsvToList } from '@transcend-io/utils';

import { ResolvedPreferenceCellKind } from './enums.js';
import type { PreferenceImportConfig } from './preferenceImportConfig.js';

/** Smallest preference topic shape the cell resolution needs. */
export interface PreferenceTopicLike {
  /**
   * Purpose the topic belongs to. The same slug can exist under different
   * purposes. Optional for callers that only matched topics by slug: an
   * absent purpose matches any purpose.
   */
  purpose?: string;
  /** Slug of the preference topic */
  slug: string;
  /** Topic type, for example `SELECT` or `MULTI_SELECT` */
  type: string;
}

/** Config value mapping for one mapped column. */
type PreferenceValueMapping = PreferenceImportConfig['columnToPurposeName'][string]['valueMapping'];

/**
 * Values that clearly mean "no preference recorded" and map to null.
 */
const NULL_VALUES = new Set(['', 'undefined', 'null', 'none', 'n/a', 'na']);

/**
 * Check whether a raw CSV value represents "no data" and should map to null.
 *
 * @returns True when the value should be treated as null
 */
export function looksNull(
  /** Raw CSV cell value */
  value: string,
): boolean {
  return NULL_VALUES.has(value.trim().toLowerCase());
}

/**
 * Look up a trimmed cell or token in a config value mapping. Inherited
 * Object properties such as "constructor" are not mappings.
 *
 * @returns The mapped value, or undefined when the key has no mapping
 */
export function getValueMappingValue(
  /** Config value mapping for one mapped column */
  valueMapping: PreferenceValueMapping,
  /** Trimmed cell or token text */
  key: string,
): string | boolean | null | undefined {
  return Object.hasOwn(valueMapping, key) ? valueMapping[key] : undefined;
}

/**
 * Longest raw cell text kept in an issue message or stored unmapped
 * value. Issue messages land in a 255-character row-error column, so
 * cell text truncates well below that bound.
 */
const MAX_STORED_RAW_VALUE_LENGTH = 100;

/**
 * Truncate raw cell text for issue messages and stored unmapped values.
 *
 * @returns The text, capped at the stored length with an ellipsis
 */
export function truncateRawCellText(
  /** Raw cell text */
  value: string,
): string {
  return value.length > MAX_STORED_RAW_VALUE_LENGTH
    ? `${value.slice(0, MAX_STORED_RAW_VALUE_LENGTH)}...`
    : value;
}

/** The cell carries no preference (mapped to null, or nothing survives token filtering). */
export interface OmitResolvedPreferenceCell {
  /** Resolution discriminator */
  kind: typeof ResolvedPreferenceCellKind.Omit;
}

/** The cell maps to a boolean choice. */
export interface BooleanResolvedPreferenceCell {
  /** Resolution discriminator */
  kind: typeof ResolvedPreferenceCellKind.Boolean;
  /** The mapped boolean value */
  value: boolean;
}

/** The whole cell maps to a string (trimmed mapping value, possibly empty). */
export interface StringResolvedPreferenceCell {
  /** Resolution discriminator */
  kind: typeof ResolvedPreferenceCellKind.String;
  /** The trimmed mapped string */
  value: string;
}

/** Every surviving token maps to a string; values are the mapped token values. */
export interface SelectValuesResolvedPreferenceCell {
  /** Resolution discriminator */
  kind: typeof ResolvedPreferenceCellKind.SelectValues;
  /** Mapped string value per surviving token */
  values: string[];
}

/** Some surviving token has no string mapping, or maps to a boolean. */
export interface UnmappedResolvedPreferenceCell {
  /** Resolution discriminator */
  kind: typeof ResolvedPreferenceCellKind.Unmapped;
  /** Surviving tokens whose mapping is not a string, in cell order */
  values: string[];
}

/** How one preference cell resolves against its column mapping. */
export type ResolvedPreferenceCell =
  | OmitResolvedPreferenceCell
  | BooleanResolvedPreferenceCell
  | StringResolvedPreferenceCell
  | SelectValuesResolvedPreferenceCell
  | UnmappedResolvedPreferenceCell;

/**
 * Resolve one preference cell against its column value mapping. This is
 * the single implementation of token filtering and mapping precedence
 * shared by validation and row mapping: a full-cell mapping wins, then
 * surviving comma tokens. A token drops out only when it maps to null,
 * or when it looks null and the config has no mapping for it, so a
 * mapped token that happens to look null-like keeps its choice.
 * Purpose-level (enabled) columns are resolved by the callers instead,
 * because their omit rule differs.
 *
 * @returns How the cell resolves
 */
export function resolvePreferenceCell({
  /** Raw cell text */
  rawValue,
  /** Config value mapping for the column */
  valueMapping,
}: {
  /** Raw cell text */
  rawValue: string;
  /** Config value mapping for the column */
  valueMapping: PreferenceValueMapping;
}): ResolvedPreferenceCell {
  const trimmedValue = rawValue.trim();
  const mappedValue = getValueMappingValue(valueMapping, trimmedValue);
  if (mappedValue === null) {
    return { kind: ResolvedPreferenceCellKind.Omit };
  }
  if (typeof mappedValue === 'boolean') {
    return { kind: ResolvedPreferenceCellKind.Boolean, value: mappedValue };
  }
  if (typeof mappedValue === 'string') {
    return {
      kind: ResolvedPreferenceCellKind.String,
      value: mappedValue.trim(),
    };
  }
  const survivingTokens = splitCsvToList(rawValue).filter((token) => {
    const tokenMapping = getValueMappingValue(valueMapping, token);
    return tokenMapping !== null && !(looksNull(token) && tokenMapping === undefined);
  });
  if (survivingTokens.length === 0) {
    return { kind: ResolvedPreferenceCellKind.Omit };
  }
  const tokenValues = survivingTokens.map((token) => getValueMappingValue(valueMapping, token));
  if (!tokenValues.every((tokenValue) => typeof tokenValue === 'string')) {
    return {
      kind: ResolvedPreferenceCellKind.Unmapped,
      values: survivingTokens.filter(
        (token) => typeof getValueMappingValue(valueMapping, token) !== 'string',
      ),
    };
  }
  const trimmedTokenValues = (tokenValues as string[]).map((value) => value.trim());
  if (survivingTokens.length > 1) {
    return {
      kind: ResolvedPreferenceCellKind.SelectValues,
      values: trimmedTokenValues,
    };
  }
  return {
    kind: ResolvedPreferenceCellKind.String,
    value: trimmedTokenValues[0]!,
  };
}
