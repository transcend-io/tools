const ISO_DATE_OR_DATETIME =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i;

/**
 * Whether a trimmed value is a valid ISO 8601 date or datetime.
 *
 * The regex alone accepts impossible calendar dates such as `2026-13-45`,
 * so the value must also parse as a real date.
 *
 * @param trimmedValue - The cell value with surrounding whitespace removed
 * @returns true when the value parses as an ISO date or datetime
 */
export function isIsoDateOrDateTime(trimmedValue: string): boolean {
  return ISO_DATE_OR_DATETIME.test(trimmedValue) && !Number.isNaN(Date.parse(trimmedValue));
}
