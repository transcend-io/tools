/** Shape guessed from a single trimmed CSV cell value. */
export type PreferenceCsvValueShape =
  | 'empty'
  | 'boolean-like'
  | 'numeric'
  | 'iso-date'
  | 'email-like'
  | 'other';

/** Profile of one CSV column across every row. */
export interface PreferenceCsvColumnProfile {
  /** Number of distinct trimmed values seen in the column */
  distinctCount: number;
  /** Distinct trimmed values in first-seen order. Present only at or under the configured cap. */
  distinctValues?: string[];
  /** Count of cells per guessed shape. Entries with a zero count are omitted. */
  shapes: Partial<Record<PreferenceCsvValueShape, number>>;
}

/** Profile of a whole parsed preference CSV. */
export interface PreferenceCsvProfile {
  /** Every header seen in any row, in first-seen order */
  headers: string[];
  /** Number of data rows */
  rowCount: number;
  /** Per-column profile keyed by header name */
  columns: Record<string, PreferenceCsvColumnProfile>;
}

const BOOLEAN_LIKE_VALUES = new Set([
  'true',
  'false',
  'y',
  'n',
  'yes',
  'no',
  '0',
  '1',
  'on',
  'off',
]);

const ISO_DATE_OR_DATETIME =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i;

/**
 * Guess the shape of one trimmed cell value.
 *
 * `0` and `1` read as boolean-like, not numeric. The boolean check runs first,
 * so the two never overlap in the counts.
 *
 * @param trimmedValue - The cell value with surrounding whitespace removed
 * @returns The guessed shape
 */
function classifyValue(trimmedValue: string): PreferenceCsvValueShape {
  if (trimmedValue === '') {
    return 'empty';
  }
  if (BOOLEAN_LIKE_VALUES.has(trimmedValue.toLowerCase())) {
    return 'boolean-like';
  }
  if (Number.isFinite(Number(trimmedValue))) {
    return 'numeric';
  }
  if (ISO_DATE_OR_DATETIME.test(trimmedValue) && !Number.isNaN(Date.parse(trimmedValue))) {
    return 'iso-date';
  }
  const atIndex = trimmedValue.indexOf('@');
  if (atIndex !== -1 && trimmedValue.indexOf('.', atIndex) !== -1) {
    return 'email-like';
  }
  return 'other';
}

/**
 * Profile parsed CSV rows: headers, distinct values, and value shapes.
 *
 * This is the pure generalization of the CLI configure command scan. It does
 * no I/O. Cell values are trimmed before counting, and a column missing from
 * a row counts as an empty cell in that row.
 *
 * @param rows - Parsed CSV rows
 * @param options - Options
 * @returns The profile
 */
export function profilePreferenceCsvRows(
  rows: Record<string, string>[],
  options?: { maxDistinctValuesPerColumn?: number },
): PreferenceCsvProfile {
  const maxDistinctValuesPerColumn = options?.maxDistinctValuesPerColumn ?? 100;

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

  const distinctValuesByColumn = new Map<string, Set<string>>();
  const shapesByColumn = new Map<string, Partial<Record<PreferenceCsvValueShape, number>>>();
  for (const header of headers) {
    distinctValuesByColumn.set(header, new Set<string>());
    shapesByColumn.set(header, {});
  }

  for (const row of rows) {
    for (const header of headers) {
      const trimmedValue = (row[header] ?? '').trim();
      distinctValuesByColumn.get(header)!.add(trimmedValue);
      const shapes = shapesByColumn.get(header)!;
      const shape = classifyValue(trimmedValue);
      shapes[shape] = (shapes[shape] ?? 0) + 1;
    }
  }

  const columns: Record<string, PreferenceCsvColumnProfile> = {};
  for (const header of headers) {
    const distinctValues = distinctValuesByColumn.get(header)!;
    const profile: PreferenceCsvColumnProfile = {
      distinctCount: distinctValues.size,
      shapes: shapesByColumn.get(header)!,
    };
    if (distinctValues.size <= maxDistinctValuesPerColumn) {
      profile.distinctValues = [...distinctValues];
    }
    columns[header] = profile;
  }

  return { headers, rowCount: rows.length, columns };
}
