import { mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';

/**
 * Derive a "prefix" for a CSV file (basename without ".csv"),
 * used to compute the receipt filename.
 *
 * @param file - The file name
 * @returns The file prefix
 */
export function getFilePrefix(file: string): string {
  return basename(file).replace('.csv', '');
}

/**
 * Ensure and return the receipts folder path.
 * Defaults to "./receipts" (the long-standing 13.x default) when no
 * receiptFileDir is provided, regardless of the upload directory.
 *
 * @param receiptFileDir - Optional directory for receipt files
 * @param directory - Optional directory containing CSV files (unused; kept for call-site symmetry)
 * @returns The receipts folder path
 */
export function computeReceiptsFolder(
  receiptFileDir: string | undefined,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  directory: string | undefined,
): string {
  const receiptsFolder = receiptFileDir || './receipts';
  mkdirSync(receiptsFolder, { recursive: true });
  return receiptsFolder;
}

/**
 * Resolve the schema file path.
 * - If user provided `schemaFilePath`, use it.
 * - Otherwise, default near the directory or next to the single file.
 *
 * @param schemaFilePath - Optional path to the schema file
 * @param directory - Optional directory containing CSV files
 * @param firstFile - The first CSV file to derive the prefix from
 * @returns The resolved schema file path
 */
export function computeSchemaFile(
  schemaFilePath: string | undefined,
  directory: string | undefined,
  firstFile: string,
): string {
  return (
    schemaFilePath ||
    (directory
      ? join(directory, '../preference-upload-schema.json')
      : `${getFilePrefix(firstFile)}-preference-upload-schema.json`)
  );
}
