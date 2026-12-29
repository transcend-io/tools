import { PreferenceTopicType } from '@transcend-io/privacy-types';

import { PreferenceImportValidationIssueCode } from './enums.js';
import {
  isValidPreferenceImportBirthDate,
  normalizeIsoTimestampToUtc,
} from './normalizePreferenceImportDates.js';
import type { PreferenceImportConfig } from './preferenceImportConfig.js';
import {
  getValueMappingValue,
  looksNull,
  resolvePreferenceCell,
  truncateRawCellText,
  type PreferenceTopicLike,
} from './resolvePreferenceCell.js';

/** One problem found while checking rows against a config. Identifier columns never carry `value`. */
export interface PreferenceImportValidationIssue {
  /** Row number within the uploaded file, counting the header as row 1. Header-level issues use row 1. */
  rowNumber: number;
  /** CSV column the issue belongs to, when it belongs to one column */
  column?: string;
  /** Machine readable issue code */
  code: PreferenceImportValidationIssueCode;
  /** Raw cell value. Always absent for identifier columns. */
  value?: string;
  /** Human readable description. Never contains identifier cell text. */
  message: string;
}

/** Exact validation totals for a set of checked rows. */
export interface PreferenceImportValidationSummary {
  /** Number of data rows checked */
  rowCount: number;
  /** Exact total issue count, including issues past the storage cap */
  issueCount: number;
  /** Exact issue count per code */
  byCode: Record<string, number>;
  /** Distinct unmapped purpose values, sorted by column then value */
  unmappedValues: { column: string; value: string }[];
  /** Distinct columns with at least one issue, in first-seen order */
  columnsWithIssues: string[];
  /** Whether any unmapped value was found, including past the storage cap */
  hasUnmappedValues: boolean;
}

/** Result of checking parsed rows against an import config. */
export interface PreferenceImportValidationResult {
  /** Stored issues, capped at the configured maximum */
  issues: PreferenceImportValidationIssue[];
  /**
   * Distinct row numbers with at least one issue, exact past the stored
   * issues cap. Header-level issues are excluded, so a caller can skip
   * exactly these rows without trusting the capped list. Rows are tracked
   * by validation phase, not row number, so a `firstRowNumber` of 0 or 1
   * cannot hide a data-row issue or misread one as a header issue.
   */
  invalidRowNumbers: number[];
  /**
   * Whether a mapped column is absent from the file header. Callers that
   * map rows must fail the whole part on this flag: mapping would silently
   * drop the missing column's values.
   */
  hasMissingMappedColumn: boolean;
  /** Exact totals, plus the part-level summary fields */
  summary: PreferenceImportValidationSummary;
}

/**
 * Check parsed CSV rows against a preference import config.
 * Null-like values auto-map to null and are never issues. Identifier cell
 * text never appears in issues or the summary.
 *
 * @returns The stored issues and the exact summary counts
 */
export function validatePreferenceImportRows({
  rows,
  headers,
  config,
  firstRowNumber = 2,
  preferenceTopics = [],
  maxIssues = 1000,
  rowNumbers,
}: {
  /** Parsed CSV rows */
  rows: Record<string, string>[];
  /** Header names in file order */
  headers: string[];
  /** Import mapping config */
  config: PreferenceImportConfig;
  /** Row number of the first data row within the uploaded file, counting the header as row 1. Offsets issues to file-level row numbers for one part of a larger file, matching the stored row error model. */
  firstRowNumber?: number;
  /** Preference topics, when the caller loaded them. Optional because upload-time validation may not load them. Topics route multi-select cells to per-token issues and let validation mirror the mapper on topic conflicts and single-select overflow. Option slug passthrough is not accepted, in validation or mapping. The config valueMapping must cover every value. */
  preferenceTopics?: PreferenceTopicLike[];
  /** Maximum number of issues and unmapped values to store. Counts stay exact past the cap. */
  maxIssues?: number;
  /** Original file row number per data row, when the parser tracked them */
  rowNumbers?: number[];
}): PreferenceImportValidationResult {
  const maxStoredIssues = Math.max(0, maxIssues);
  const allHeaders = [...new Set(headers)];
  const headerSet = new Set(allHeaders);
  const identifierColumns = Object.keys(config.columnToIdentifier);
  const identifierColumnSet = new Set(identifierColumns);
  const hasMissingIdentifierColumn = identifierColumns.some((column) => !headerSet.has(column));
  const purposeColumns = Object.keys(config.columnToPurposeName).filter(
    (column) => !identifierColumnSet.has(column),
  );
  const metadataColumns = Object.keys(config.columnToMetadata ?? {});
  const ignoredColumns = new Set(config.columnsToIgnore ?? []);
  const singleColumns = [
    config.timestampColumn,
    config.localeColumn,
    config.birthDateColumn,
  ].filter((column): column is string => typeof column === 'string');
  const purposeColumnByPurpose = new Map<string, string>();
  for (const [column, mapping] of Object.entries(config.columnToPurposeName)) {
    if (
      mapping.preference === null &&
      !identifierColumnSet.has(column) &&
      !purposeColumnByPurpose.has(mapping.purpose)
    ) {
      purposeColumnByPurpose.set(mapping.purpose, column);
    }
  }

  const issues: PreferenceImportValidationIssue[] = [];
  const byCode: Record<string, number> = {};
  const unmappedValueKeys = new Set<string>();
  const unmappedValues: { column: string; value: string }[] = [];
  let hasUnmappedValues = false;
  const columnsWithIssues: string[] = [];
  const columnsWithIssuesSeen = new Set<string>();

  const invalidRowNumberSet = new Set<number>();
  // Header issues are recorded before the row loop. Tracking the phase
  // keeps them out of the invalid row set for any firstRowNumber, instead
  // of guessing from the issue's row number.
  let isHeaderPhase = true;
  let hasMissingMappedColumn = false;
  const recordIssue = (issue: PreferenceImportValidationIssue): void => {
    byCode[issue.code] = (byCode[issue.code] ?? 0) + 1;
    if (isHeaderPhase) {
      if (
        issue.code === PreferenceImportValidationIssueCode.MissingColumn ||
        issue.code === PreferenceImportValidationIssueCode.MissingIdentifier
      ) {
        hasMissingMappedColumn = true;
      }
    } else {
      invalidRowNumberSet.add(issue.rowNumber);
    }
    if (issue.column !== undefined && !columnsWithIssuesSeen.has(issue.column)) {
      columnsWithIssuesSeen.add(issue.column);
      columnsWithIssues.push(issue.column);
    }
    if (issues.length < maxStoredIssues) {
      // Messages land in a 255-character row-error column, so cap the
      // finished message, not only the cell text interpolated into it.
      const maxMessageLength = 255;
      const ellipsisLength = '...'.length;
      const storedIssue =
        issue.message.length > maxMessageLength
          ? {
              ...issue,
              message: `${issue.message.slice(0, maxMessageLength - ellipsisLength)}...`,
            }
          : issue;
      issues.push(storedIssue);
    }
  };

  const recordUnmappedValue = (column: string, value: string): void => {
    hasUnmappedValues = true;
    if (unmappedValues.length >= maxStoredIssues) {
      return;
    }
    const storedValue = truncateRawCellText(value);
    const key = `${column}\u0000${storedValue}`;
    if (!unmappedValueKeys.has(key)) {
      unmappedValueKeys.add(key);
      unmappedValues.push({ column, value: storedValue });
    }
  };

  for (const column of identifierColumns) {
    if (!headerSet.has(column)) {
      recordIssue({
        rowNumber: 1,
        column,
        code: PreferenceImportValidationIssueCode.MissingIdentifier,
        message: `Identifier column "${column}" is missing from the file header.`,
      });
    }
  }

  for (const column of [...purposeColumns, ...metadataColumns, ...singleColumns]) {
    if (!headerSet.has(column)) {
      recordIssue({
        rowNumber: 1,
        column,
        code: PreferenceImportValidationIssueCode.MissingColumn,
        message: `Column "${column}" is mapped in the config but missing from the file header.`,
      });
    }
  }

  const explainedColumns = new Set<string>([
    ...identifierColumns,
    ...Object.keys(config.columnToPurposeName),
    ...metadataColumns,
    ...ignoredColumns,
    ...singleColumns,
  ]);
  for (const header of allHeaders) {
    // When an identifier column is missing, the first data row may have
    // been taken as the header, so header text is untrusted cell data:
    // keep it out of issues and the summary columns list.
    if (!explainedColumns.has(header) && !hasMissingIdentifierColumn) {
      recordIssue({
        rowNumber: 1,
        column: header,
        code: PreferenceImportValidationIssueCode.UnmappedColumn,
        message: `Column "${header}" has no mapping in the config.`,
      });
    }
  }

  isHeaderPhase = false;
  rows.forEach((row, rowIndex) => {
    const rowNumber = rowNumbers?.[rowIndex] ?? firstRowNumber + rowIndex;

    const presentIdentifierColumns = identifierColumns.filter((column) => headerSet.has(column));
    const allIdentifiersMissing =
      presentIdentifierColumns.length > 0 &&
      presentIdentifierColumns.every((column) => looksNull(row[column] ?? ''));
    for (const column of identifierColumns) {
      if (!headerSet.has(column)) {
        continue;
      }
      if (allIdentifiersMissing && looksNull(row[column] ?? '')) {
        recordIssue({
          rowNumber,
          column,
          code: PreferenceImportValidationIssueCode.MissingIdentifier,
          message: `Missing identifier value in column "${column}" on row ${rowNumber}.`,
        });
      }
    }

    const purposesWithEntries = new Set<string>();
    const purposesWithEnabled = new Set<string>();
    const purposesWithFlaggedCells = new Set<string>();
    const enabledValueByPurpose = new Map<string, boolean>();
    const enabledColumnByPurpose = new Map<string, string>();
    // First choice seen per purpose and topic on this row. The mapper
    // throws when a later column disagrees, so validation flags it here.
    // Known multi-select topics merge instead and never reach this map.
    const preferenceChoiceByTopic = new Map<string, string>();
    const recordPreferenceChoice = ({
      column,
      purpose,
      preference,
      choiceKey,
      rawValue,
    }: {
      column: string;
      purpose: string;
      preference: string;
      choiceKey: string;
      rawValue: string;
    }): void => {
      const topicKey = `${purpose}\u0000${preference}`;
      const existingChoice = preferenceChoiceByTopic.get(topicKey);
      if (existingChoice === undefined) {
        preferenceChoiceByTopic.set(topicKey, choiceKey);
        return;
      }
      if (existingChoice !== choiceKey) {
        recordIssue({
          rowNumber,
          column,
          code: PreferenceImportValidationIssueCode.ConflictingValue,
          value: truncateRawCellText(rawValue),
          message: `Conflicting values for preference "${preference}" of purpose "${purpose}" in column "${column}".`,
        });
      }
    };

    for (const [column, mapping] of Object.entries(config.columnToPurposeName)) {
      if (identifierColumnSet.has(column) || !headerSet.has(column)) {
        continue;
      }
      const rawValue = row[column] ?? '';
      const trimmedValue = rawValue.trim();
      const topic =
        mapping.preference === null
          ? undefined
          : preferenceTopics.find(
              (candidate) =>
                candidate.slug === mapping.preference &&
                (!candidate.purpose || candidate.purpose === mapping.purpose),
            );
      const resolved =
        mapping.preference === null
          ? undefined
          : resolvePreferenceCell({
              rawValue,
              valueMapping: mapping.valueMapping,
            });

      if (topic?.type === PreferenceTopicType.MultiSelect) {
        // Bad tokens come from the resolver, plus a whole-cell boolean
        // mapping, which cannot become select values. Validation never
        // re-derives the resolver's token rules here.
        const unmappedTokens =
          resolved === undefined ||
          resolved.kind === 'omit' ||
          resolved.kind === 'string' ||
          resolved.kind === 'selectValues'
            ? []
            : resolved.kind === 'boolean'
              ? [trimmedValue]
              : [...new Set(resolved.values)];
        if (unmappedTokens.length === 0) {
          // A cell whose mapped values all trim to empty omits the purpose
          // entry in the mapper, so it must not count as an entry here.
          const hasSurvivingChoice =
            resolved !== undefined &&
            ((resolved.kind === 'string' && resolved.value !== '') ||
              (resolved.kind === 'selectValues' && resolved.values.some((value) => value !== '')));
          if (hasSurvivingChoice) {
            purposesWithEntries.add(mapping.purpose);
          }
          continue;
        }
        purposesWithFlaggedCells.add(mapping.purpose);
        for (const token of unmappedTokens) {
          recordUnmappedValue(column, token);
          recordIssue({
            rowNumber,
            column,
            code: PreferenceImportValidationIssueCode.UnmappedToken,
            value: truncateRawCellText(rawValue),
            message:
              `Value "${truncateRawCellText(rawValue)}" in column "${column}" has unmapped token "${truncateRawCellText(token)}" ` +
              `for purpose "${mapping.purpose}", preference "${mapping.preference}".`,
          });
        }
        continue;
      }

      if (mapping.preference === null) {
        const mappedValue = getValueMappingValue(mapping.valueMapping, trimmedValue);
        const isAccepted =
          mappedValue === null ||
          typeof mappedValue === 'boolean' ||
          (mappedValue === undefined && looksNull(trimmedValue));
        if (isAccepted) {
          if (typeof mappedValue === 'boolean') {
            purposesWithEntries.add(mapping.purpose);
            purposesWithEnabled.add(mapping.purpose);
            const firstEnabledValue = enabledValueByPurpose.get(mapping.purpose);
            if (firstEnabledValue === undefined) {
              enabledValueByPurpose.set(mapping.purpose, mappedValue);
              enabledColumnByPurpose.set(mapping.purpose, column);
            } else if (firstEnabledValue !== mappedValue) {
              recordIssue({
                rowNumber,
                column,
                code: PreferenceImportValidationIssueCode.ConflictingPurposeValue,
                value: truncateRawCellText(trimmedValue),
                message:
                  `Purpose "${mapping.purpose}" has conflicting enabled values in columns ` +
                  `"${enabledColumnByPurpose.get(mapping.purpose)}" and "${column}" on row ${rowNumber}.`,
              });
            }
          }
          continue;
        }
      } else if (resolved !== undefined && resolved.kind !== 'unmapped') {
        // Track the purpose outcome the mapper will produce, so rows it
        // would reject for a missing enabled value are flagged here. A
        // result kind the topic type cannot accept falls through to the
        // unmapped-value issue below, matching the mapper's type check.
        const acceptsKind =
          topic?.type === PreferenceTopicType.Boolean
            ? resolved.kind === 'omit' || resolved.kind === 'boolean'
            : topic?.type === PreferenceTopicType.Select
              ? resolved.kind === 'omit' || resolved.kind === 'string'
              : true;
        // Mirror the mapper choice for this cell. Values that trim to
        // empty leave no choice and no purpose entry, like an omit.
        const survivingSelectValues =
          resolved.kind === 'selectValues'
            ? [
                ...new Set(
                  resolved.values.map((value) => value.trim()).filter((value) => value !== ''),
                ),
              ].sort((a, b) => a.localeCompare(b))
            : undefined;
        const isKnownSingleSelectTopic =
          topic !== undefined && topic.type !== PreferenceTopicType.MultiSelect;
        // A known single-select topic with several surviving values throws
        // in the mapper before any kind check, so flag it here too instead
        // of the generic unmapped-value issue below.
        if (
          resolved.kind === 'selectValues' &&
          topic?.type === PreferenceTopicType.Select &&
          (survivingSelectValues?.length ?? 0) > 1
        ) {
          purposesWithFlaggedCells.add(mapping.purpose);
          recordIssue({
            rowNumber,
            column,
            code: PreferenceImportValidationIssueCode.ConflictingValue,
            value: truncateRawCellText(rawValue),
            message: `Column "${column}" (purpose=${mapping.purpose}, preference=${mapping.preference}) maps to multiple values for a single-select topic.`,
          });
          continue;
        }
        if (acceptsKind) {
          const choiceKey =
            resolved.kind === 'boolean'
              ? `boolean:${resolved.value}`
              : resolved.kind === 'string'
                ? resolved.value === ''
                  ? undefined
                  : `value:${resolved.value}`
                : resolved.kind === 'selectValues'
                  ? survivingSelectValues!.length === 0
                    ? undefined
                    : isKnownSingleSelectTopic
                      ? `value:${survivingSelectValues![0]!}`
                      : `values:${survivingSelectValues!.join('\u0000')}`
                  : undefined;
          if (choiceKey !== undefined && mapping.preference !== null) {
            purposesWithEntries.add(mapping.purpose);
            recordPreferenceChoice({
              column,
              purpose: mapping.purpose,
              preference: mapping.preference,
              choiceKey,
              rawValue,
            });
          }
          continue;
        }
      }
      purposesWithFlaggedCells.add(mapping.purpose);
      recordUnmappedValue(column, trimmedValue);
      recordIssue({
        rowNumber,
        column,
        code: PreferenceImportValidationIssueCode.UnmappedValue,
        value: truncateRawCellText(trimmedValue),
        message:
          topic?.type === PreferenceTopicType.Boolean && resolved?.kind !== 'unmapped'
            ? `Value "${truncateRawCellText(trimmedValue)}" in column "${column}" maps to a non-boolean value ` +
              `for purpose "${mapping.purpose}", preference "${mapping.preference}".`
            : topic?.type === PreferenceTopicType.Select && resolved?.kind !== 'unmapped'
              ? `Value "${truncateRawCellText(trimmedValue)}" in column "${column}" maps to a non-string value ` +
                `for purpose "${mapping.purpose}", preference "${mapping.preference}".`
              : `Value "${truncateRawCellText(trimmedValue)}" in column "${column}" has no mapping ` +
                `for purpose "${mapping.purpose}".`,
      });
    }

    for (const purpose of purposesWithEntries) {
      if (purposesWithEnabled.has(purpose) || purposesWithFlaggedCells.has(purpose)) {
        continue;
      }
      const purposeColumn = purposeColumnByPurpose.get(purpose);
      if (purposeColumn !== undefined && !headerSet.has(purposeColumn)) {
        // The header-level missing-column issue already blocks the part.
        continue;
      }
      recordIssue({
        rowNumber,
        column: purposeColumn,
        code: PreferenceImportValidationIssueCode.MissingPurposeEnabled,
        message:
          purposeColumn !== undefined
            ? `Purpose "${purpose}" has preference values on row ${rowNumber} but no enabled value in column "${purposeColumn}".`
            : `Purpose "${purpose}" has preference values on row ${rowNumber} but no enabled value.`,
      });
    }

    if (config.timestampColumn !== undefined && headerSet.has(config.timestampColumn)) {
      const column = config.timestampColumn;
      const rawValue = row[column] ?? '';
      const trimmedValue = rawValue.trim();
      if (!looksNull(trimmedValue) && normalizeIsoTimestampToUtc(trimmedValue) === undefined) {
        const isIdentifierColumn = identifierColumnSet.has(column);
        recordIssue({
          rowNumber,
          column,
          code: PreferenceImportValidationIssueCode.InvalidTimestamp,
          value: isIdentifierColumn ? undefined : truncateRawCellText(rawValue),
          message: isIdentifierColumn
            ? `Invalid ISO timestamp in column "${column}" on row ${rowNumber}.`
            : `Invalid ISO timestamp in column "${column}" on row ${rowNumber}: "${truncateRawCellText(rawValue)}".`,
        });
      }
    }

    if (config.birthDateColumn !== undefined && headerSet.has(config.birthDateColumn)) {
      const column = config.birthDateColumn;
      const rawValue = row[column] ?? '';
      const trimmedValue = rawValue.trim();
      if (!looksNull(trimmedValue) && !isValidPreferenceImportBirthDate(trimmedValue)) {
        recordIssue({
          rowNumber,
          column,
          code: PreferenceImportValidationIssueCode.InvalidBirthDate,
          message: `Invalid birth date in column "${column}" on row ${rowNumber}.`,
        });
      }
    }
  });

  unmappedValues.sort((a, b) => {
    const columnOrder = a.column.localeCompare(b.column);
    return columnOrder !== 0 ? columnOrder : a.value.localeCompare(b.value);
  });

  const issueCount = Object.values(byCode).reduce((total, count) => total + count, 0);
  return {
    issues,
    invalidRowNumbers: [...invalidRowNumberSet].sort((a, b) => a - b),
    hasMissingMappedColumn,
    summary: {
      rowCount: rows.length,
      issueCount,
      byCode,
      unmappedValues,
      columnsWithIssues,
      hasUnmappedValues,
    },
  };
}

/**
 * Topic shape accepted by the positional validation entry point. The
 * `purpose` field accepts either a purpose slug string or a loaded topic
 * purpose object. When neither is present, topics match by slug only.
 */
export interface LegacyPreferenceTopicLike {
  /** Purpose the topic belongs to, as a slug or a loaded purpose object */
  purpose?: string | { trackingType: string };
  /** Slug of the preference topic */
  slug: string;
  /** Topic type, for example `SELECT` or `MULTI_SELECT` */
  type: string;
  /** Option values the topic allows. Accepted for compatibility; slug passthrough is not checked. */
  preferenceOptionValues?: { slug: string }[];
}

/**
 * Collect every header seen in any row, in first-seen order.
 *
 * @param rows - Parsed CSV rows
 * @returns The header list
 */
export function collectHeaders(rows: Record<string, string>[]): string[] {
  const headers: string[] = [];
  const seenHeaders = new Set<string>();
  for (const row of rows) {
    for (const header of Object.keys(row)) {
      if (!seenHeaders.has(header)) {
        seenHeaders.add(header);
        headers.push(header);
      }
    }
  }
  return headers;
}

/**
 * Check parsed CSV rows against a preference import config, using the
 * positional calling convention existing SDK consumers use.
 *
 * Rules match `validatePreferenceImportRows`: null-like values auto-map
 * to null and are never issues, option slug passthrough is not accepted,
 * and identifier cell text never appears in issues or the summary. Row
 * numbers count the header as row 1, matching the stored row error model.
 *
 * @param rows - Parsed CSV rows
 * @param config - The import config to check against
 * @param options - Options
 * @returns The stored issues and the exact summary counts
 */
export function validatePreferenceCsvRowsAgainstConfig(
  rows: Record<string, string>[],
  config: PreferenceImportConfig,
  options?: {
    /** Preference topics, when the caller loaded them */
    preferenceTopics?: LegacyPreferenceTopicLike[];
    /** Maximum number of issues and unmapped values to store */
    maxIssues?: number;
    /** Header names in file order. Defaults to the union of row keys. */
    headers?: string[];
    /** Row number of the first data row. Defaults to 2 (header is row 1). */
    firstRowNumber?: number;
    /** Original file row number per data row, when the parser tracked them */
    rowNumbers?: number[];
  },
): PreferenceImportValidationResult {
  const preferenceTopics = (options?.preferenceTopics ?? []).map((topic) => ({
    slug: topic.slug,
    type: topic.type,
    purpose: typeof topic.purpose === 'string' ? topic.purpose : topic.purpose?.trackingType,
  }));
  return validatePreferenceImportRows({
    rows,
    headers: options?.headers ?? collectHeaders(rows),
    config,
    firstRowNumber: options?.firstRowNumber,
    rowNumbers: options?.rowNumbers,
    preferenceTopics,
    maxIssues: options?.maxIssues,
  });
}
