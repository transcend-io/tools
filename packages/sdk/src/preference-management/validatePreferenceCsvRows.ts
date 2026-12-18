import { PreferenceTopicType } from '@transcend-io/privacy-types';
import { splitCsvToList } from '@transcend-io/utils';

import type { PreferenceImportConfig } from './preferenceImportConfig.js';

/**
 * Smallest preference topic shape the validator needs.
 *
 * Callers pass the topics they already loaded. This avoids coupling the
 * validator to the full topic response shape.
 */
export interface PreferenceTopicLike {
  /** Slug of the preference topic */
  slug: string;
  /** Topic type, for example `SELECT` or `MULTI_SELECT` */
  type: string;
  /** Option values the topic allows */
  preferenceOptionValues: { slug: string }[];
}

/** Machine readable reason for one validation issue. */
export type PreferenceImportValidationIssueCode =
  | 'unmapped-column'
  | 'missing-column'
  | 'unmapped-value'
  | 'unmapped-token'
  | 'missing-identifier'
  | 'invalid-timestamp';

/**
 * One problem found while checking rows against a config.
 *
 * Identifier columns never carry `value`. Their messages never include cell
 * text. Purpose column issues carry the raw cell so the config can be fixed.
 */
export interface PreferenceImportValidationIssue {
  /** 1-based data row number. 0 means the issue is at header level. */
  rowNumber: number;
  /** CSV column the issue belongs to, when it belongs to one column */
  column?: string;
  /** Machine readable issue code */
  code: PreferenceImportValidationIssueCode;
  /** Raw cell value. Always absent for identifier columns. */
  value?: string;
  /** Human readable description */
  message: string;
}

/** Result of checking parsed rows against an import config. */
export interface PreferenceImportValidationResult {
  /** Stored issues, capped at the configured maximum */
  issues: PreferenceImportValidationIssue[];
  /** Exact totals. These stay correct even when stored issues are capped. */
  summary: {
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
  };
}

/** Values that clearly mean "no preference recorded" and map to null. Mirrors the CLI. */
const NULL_VALUES = new Set(['', 'undefined', 'null', 'none', 'n/a', 'na']);

const ISO_DATE_OR_DATETIME =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i;

/**
 * Check whether a raw CSV value represents "no data" and should map to null.
 *
 * @param value - Raw CSV cell value
 * @returns true when the value should be treated as null (no preference)
 */
function looksNull(value: string): boolean {
  return NULL_VALUES.has(value.trim().toLowerCase());
}

/**
 * Whether a trimmed value is a valid ISO 8601 date or datetime.
 *
 * @param trimmedValue - The cell value with surrounding whitespace removed
 * @returns true when the value parses as an ISO date or datetime
 */
function isIsoDateOrDateTime(trimmedValue: string): boolean {
  return ISO_DATE_OR_DATETIME.test(trimmedValue) && !Number.isNaN(Date.parse(trimmedValue));
}

/**
 * Collect every header seen in any row, in first-seen order.
 *
 * @param rows - Parsed CSV rows
 * @returns The header list
 */
function collectHeaders(rows: Record<string, string>[]): string[] {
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
 * Check parsed CSV rows against a preference import config.
 *
 * The rules mirror the CLI upload path. Null-like values (`''`, `undefined`,
 * `null`, `none`, `n/a`, `na`, in any case) auto-map to null and are never
 * issues. Select values that already are option slugs need no mapping entry.
 * Every multi-select token must be an option slug, a mapped value, or null-like.
 * Identifier cell text never appears in issues or the summary.
 *
 * @param rows - Parsed CSV rows
 * @param config - The import config to check against
 * @param options - Options
 * @returns The stored issues and the exact summary counts
 */
export function validatePreferenceCsvRowsAgainstConfig(
  rows: Record<string, string>[],
  config: PreferenceImportConfig,
  options?: { preferenceTopics?: PreferenceTopicLike[]; maxIssues?: number },
): PreferenceImportValidationResult {
  const preferenceTopics = options?.preferenceTopics ?? [];
  const maxStoredIssues = Math.max(0, options?.maxIssues ?? 1000);

  const headers = collectHeaders(rows);
  const headerSet = new Set(headers);
  const identifierColumns = Object.keys(config.columnToIdentifier);
  const identifierColumnSet = new Set(identifierColumns);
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

  const issues: PreferenceImportValidationIssue[] = [];
  const byCode: Record<string, number> = {};
  const unmappedValueKeys = new Set<string>();
  const unmappedValues: { column: string; value: string }[] = [];
  const columnsWithIssues: string[] = [];
  const columnsWithIssuesSeen = new Set<string>();

  /**
   * Record one issue. Counts always move. Storage stops at the cap.
   * Identifier columns never carry the cell value.
   *
   * @param issue - The issue to record
   */
  const recordIssue = (issue: PreferenceImportValidationIssue): void => {
    byCode[issue.code] = (byCode[issue.code] ?? 0) + 1;
    if (issue.column !== undefined && !columnsWithIssuesSeen.has(issue.column)) {
      columnsWithIssuesSeen.add(issue.column);
      columnsWithIssues.push(issue.column);
    }
    if (issues.length < maxStoredIssues) {
      issues.push(issue);
    }
  };

  /**
   * Remember one distinct unmapped purpose value for the summary.
   *
   * @param column - The purpose column
   * @param value - The unmapped cell or token text
   */
  const recordUnmappedValue = (column: string, value: string): void => {
    const key = `${column}\u0000${value}`;
    if (!unmappedValueKeys.has(key)) {
      unmappedValueKeys.add(key);
      unmappedValues.push({ column, value });
    }
  };

  // Header level: identifier columns absent from the file are missing
  // identifiers. The more specific code wins over missing-column.
  for (const column of identifierColumns) {
    if (!headerSet.has(column)) {
      recordIssue({
        rowNumber: 0,
        column,
        code: 'missing-identifier',
        message: `Identifier column "${column}" is missing from the file header.`,
      });
    }
  }

  // Header level: purpose, metadata, and single-personality columns the
  // config maps but the file does not have.
  for (const column of [...purposeColumns, ...metadataColumns, ...singleColumns]) {
    if (!headerSet.has(column)) {
      recordIssue({
        rowNumber: 0,
        column,
        code: 'missing-column',
        message: `Column "${column}" is mapped in the config but missing from the file header.`,
      });
    }
  }

  // Header level: file columns no config entry explains.
  const explainedColumns = new Set<string>([
    ...identifierColumns,
    ...Object.keys(config.columnToPurposeName),
    ...metadataColumns,
    ...ignoredColumns,
    ...singleColumns,
  ]);
  for (const header of headers) {
    if (!explainedColumns.has(header)) {
      recordIssue({
        rowNumber: 0,
        column: header,
        code: 'unmapped-column',
        message: `Column "${header}" has no mapping in the config.`,
      });
    }
  }

  // Row level checks.
  rows.forEach((row, rowIndex) => {
    const rowNumber = rowIndex + 1;

    for (const column of identifierColumns) {
      if (!headerSet.has(column)) {
        continue;
      }
      if ((row[column] ?? '').trim() === '') {
        recordIssue({
          rowNumber,
          column,
          code: 'missing-identifier',
          message: `Missing identifier value in column "${column}" on row ${rowNumber}.`,
        });
      }
    }

    for (const [column, mapping] of Object.entries(config.columnToPurposeName)) {
      if (identifierColumnSet.has(column) || !headerSet.has(column)) {
        continue;
      }
      const rawValue = row[column] ?? '';
      const topic =
        mapping.preference === null
          ? undefined
          : preferenceTopics.find((candidate) => candidate.slug === mapping.preference);
      const optionSlugs = new Set((topic?.preferenceOptionValues ?? []).map(({ slug }) => slug));

      if (topic?.type === PreferenceTopicType.MultiSelect) {
        const tokens = [...new Set(splitCsvToList(rawValue))];
        for (const token of tokens) {
          const isMapped = mapping.valueMapping[token] !== undefined;
          if (isMapped || optionSlugs.has(token) || looksNull(token)) {
            continue;
          }
          recordUnmappedValue(column, token);
          recordIssue({
            rowNumber,
            column,
            code: 'unmapped-token',
            value: rawValue,
            message:
              `Value "${rawValue}" in column "${column}" has unmapped token "${token}" ` +
              `for purpose "${mapping.purpose}", preference "${mapping.preference}".`,
          });
        }
        continue;
      }

      const isMapped = mapping.valueMapping[rawValue] !== undefined;
      const isSelectSlug = topic?.type === PreferenceTopicType.Select && optionSlugs.has(rawValue);
      if (isMapped || isSelectSlug || looksNull(rawValue)) {
        continue;
      }
      recordUnmappedValue(column, rawValue);
      recordIssue({
        rowNumber,
        column,
        code: 'unmapped-value',
        value: rawValue,
        message:
          `Value "${rawValue}" in column "${column}" has no mapping ` +
          `for purpose "${mapping.purpose}".`,
      });
    }

    if (config.timestampColumn !== undefined && headerSet.has(config.timestampColumn)) {
      const column = config.timestampColumn;
      const rawValue = row[column] ?? '';
      const trimmedValue = rawValue.trim();
      if (trimmedValue !== '' && !isIsoDateOrDateTime(trimmedValue)) {
        const isIdentifierColumn = identifierColumnSet.has(column);
        recordIssue({
          rowNumber,
          column,
          code: 'invalid-timestamp',
          value: isIdentifierColumn ? undefined : rawValue,
          message: isIdentifierColumn
            ? `Invalid ISO timestamp in column "${column}" on row ${rowNumber}.`
            : `Invalid ISO timestamp in column "${column}" on row ${rowNumber}: "${rawValue}".`,
        });
      }
    }
  });

  unmappedValues.sort((a, b) => {
    const columnOrder = a.column.localeCompare(b.column);
    return columnOrder !== 0 ? columnOrder : a.value.localeCompare(b.value);
  });

  return {
    issues,
    summary: {
      rowCount: rows.length,
      issueCount: Object.values(byCode).reduce((total, count) => total + count, 0),
      byCode,
      unmappedValues,
      columnsWithIssues,
    },
  };
}
