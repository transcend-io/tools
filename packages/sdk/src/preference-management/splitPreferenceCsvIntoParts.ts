/**
 * Split CSV text into row-aligned parts that each carry the header row.
 *
 * The splitter is a pure string scan. It tracks quoted fields, so commas,
 * newlines, and doubled quotes inside quotes never break a row. Every part
 * holds at most `rowsPerPart` data rows, starts with the header line, and
 * ends with a trailing newline. Line endings normalize to LF.
 *
 * @param csvText - The full CSV text
 * @param options - Options
 * @returns One string per part. Empty input returns an empty list.
 * @throws RangeError when `rowsPerPart` is not positive
 */
export function splitPreferenceCsvIntoParts(
  csvText: string,
  options?: { rowsPerPart?: number },
): string[] {
  const requestedRowsPerPart = options?.rowsPerPart ?? 5000;
  if (!Number.isFinite(requestedRowsPerPart) || requestedRowsPerPart <= 0) {
    throw new RangeError(`rowsPerPart must be a positive number, got ${requestedRowsPerPart}`);
  }
  const rowsPerPart = Math.max(1, Math.floor(requestedRowsPerPart));

  if (csvText === '') {
    return [];
  }

  const normalizedText = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const records: string[] = [];
  let recordStart = 0;
  let inQuotes = false;
  for (let index = 0; index < normalizedText.length; index += 1) {
    const char = normalizedText[index];
    if (char === '"') {
      if (inQuotes && normalizedText[index + 1] === '"') {
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === '\n' && !inQuotes) {
      records.push(normalizedText.slice(recordStart, index));
      recordStart = index + 1;
    }
  }
  if (recordStart < normalizedText.length) {
    records.push(normalizedText.slice(recordStart));
  }

  const [headerLine, ...dataRecords] = records;
  const parts: string[] = [];
  for (let start = 0; start < dataRecords.length; start += rowsPerPart) {
    const chunk = dataRecords.slice(start, start + rowsPerPart);
    parts.push([headerLine, ...chunk].join('\n') + '\n');
  }
  if (parts.length === 0) {
    parts.push(headerLine + '\n');
  }
  return parts;
}
