const ISO_DATE_OR_DATETIME =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i;

const ISO_DATE_OR_DATETIME_PARTS =
  /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?)(Z|[+-]\d{2}:?\d{2})?)?$/i;

const BIRTHDATE_FULL = /^(\d{4})-(\d{2})-(\d{2})$/;
const BIRTHDATE_YEAR_MONTH = /^(\d{4})-(\d{2})$/;
const BIRTHDATE_MONTH_YEAR = /^(\d{2})-(\d{4})$/;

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

/**
 * Normalize an ISO date or datetime cell to its UTC ISO string. A datetime
 * with no offset is read as UTC, matching date-only cells, so the host
 * timezone cannot shift the stored instant. Nonexistent calendar dates
 * (for example February 30) are rejected instead of rolling forward.
 *
 * @param trimmedValue - The cell value with surrounding whitespace removed
 * @returns The UTC ISO string, or undefined when the value is not an ISO
 *   date or datetime
 */
export function normalizeIsoTimestampToUtc(trimmedValue: string): string | undefined {
  const match = ISO_DATE_OR_DATETIME_PARTS.exec(trimmedValue);
  if (match === null) {
    return undefined;
  }
  const datePart = match[1]!;
  const [yearText, monthText, dayText] = datePart.split('-');
  const calendarCheck = new Date(
    Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText)),
  );
  if (
    calendarCheck.getUTCFullYear() !== Number(yearText) ||
    calendarCheck.getUTCMonth() !== Number(monthText) - 1 ||
    calendarCheck.getUTCDate() !== Number(dayText)
  ) {
    return undefined;
  }
  const timePart = match[2] as string | undefined;
  const zonePart = match[3] as string | undefined;
  // The cell format allows an offset without a colon (for example
  // +0200). Date parsing only accepts the colon form by spec, so
  // insert the colon instead of relying on lenient runtime parsing.
  const normalizedZonePart = zonePart?.replace(/^([+-]\d{2})(\d{2})$/, '$1:$2').toUpperCase();
  const utcCandidate =
    timePart === undefined
      ? `${datePart}T00:00:00Z`
      : `${datePart}T${timePart}${normalizedZonePart ?? 'Z'}`;
  const parsed = new Date(utcCandidate);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

/**
 * Whether a trimmed birth date cell matches YYYY-MM-DD, YYYY-MM, or
 * MM-YYYY as a real calendar date. Nonexistent dates such as February 31
 * are rejected.
 *
 * @param trimmedValue - The cell value with surrounding whitespace removed
 * @returns True when the value is an accepted birth date format
 */
export function isValidPreferenceImportBirthDate(trimmedValue: string): boolean {
  const fullMatch = BIRTHDATE_FULL.exec(trimmedValue);
  if (fullMatch !== null) {
    const year = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const day = Number(fullMatch[3]);
    const calendarCheck = new Date(Date.UTC(year, month - 1, day));
    return (
      calendarCheck.getUTCFullYear() === year &&
      calendarCheck.getUTCMonth() === month - 1 &&
      calendarCheck.getUTCDate() === day
    );
  }
  const yearMonthMatch = BIRTHDATE_YEAR_MONTH.exec(trimmedValue);
  if (yearMonthMatch !== null) {
    const month = Number(yearMonthMatch[2]);
    return month >= 1 && month <= 12;
  }
  const monthYearMatch = BIRTHDATE_MONTH_YEAR.exec(trimmedValue);
  if (monthYearMatch !== null) {
    const month = Number(monthYearMatch[1]);
    return month >= 1 && month <= 12;
  }
  return false;
}
