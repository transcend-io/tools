import path from 'node:path';
import type { Readable } from 'node:stream';

import {
  createSombraGotInstance,
  decodePreferenceImportConfig,
  PreferenceImportValidationIssueCode,
  profilePreferenceCsvRows,
  validatePreferenceCsvRowsAgainstConfig,
  type PreferenceCsvProfile,
  type PreferenceImportConfig,
  type PreferenceImportValidationIssue,
} from '@transcend-io/sdk';
import colors from 'colors';
import { parse as csvParse } from 'csv-parse';

import type { LocalContext } from '../../../context.js';
import { doneInputValidation } from '../../../lib/cli/done-input-validation.js';

/** Flags for the import-preferences command */
export interface ImportPreferencesCommandFlags {
  auth: string;
  sombraAuth?: string;
  transcendUrl: string;
  file: string;
  configFile?: string;
  configId?: string;
  dryRun: boolean;
  wait: boolean;
  pollIntervalSeconds: number;
  timeoutMinutes?: number;
  reportFile?: string;
}

/** Network and filesystem seams. Tests inject fakes for every field. */
export interface ImportPreferencesDeps {
  fetchFn: typeof fetch;
  sleepFn: (milliseconds: number) => Promise<void>;
  resolveSombraBaseUrl: (args: {
    transcendUrl: string;
    auth: string;
    sombraAuth?: string;
    sombraUrl?: string;
  }) => Promise<string>;
  readFile: (filePath: string) => Promise<string>;
  writeFile: (filePath: string, contents: string) => Promise<void>;
  createReadStream: (filePath: string) => Readable;
  statFile: (filePath: string) => Promise<{ size: number }>;
}

/** Pinned server response for one uploaded part */
interface PartUploadResponse {
  importId: string;
  partNumber: number;
  rowCount: number;
  validationSummary?: Record<string, unknown>;
  needsInput?: boolean;
}

/** One part entry in the JSON report */
interface PartReport {
  partNumber: number;
  rowCount: number;
  firstRowNumber: number;
  needsInput?: boolean;
  validationSummary?: Record<string, unknown>;
}

/**
 * Lifecycle status returned by the preference import control API.
 *
 * Values mirror the backend `PreferenceImportStatus` enum.
 */
export enum PreferenceImportStatus {
  Uploading = 'UPLOADING',
  NeedsInput = 'NEEDS_INPUT',
  Ready = 'READY',
  Queued = 'QUEUED',
  Processing = 'PROCESSING',
  Paused = 'PAUSED',
  Completed = 'COMPLETED',
  CompletedWithErrors = 'COMPLETED_WITH_ERRORS',
  Failed = 'FAILED',
  Cancelled = 'CANCELLED',
}

const MAX_FILE_BYTES = 5 * 1024 * 1024 * 1024;
const ROWS_PER_PART = 5000;
const PROFILE_ROW_LIMIT = 1000;
const MAX_STORED_ISSUES = 1000;
const MAX_PART_ATTEMPTS = 3;
const DEFAULT_REPORT_NAME = 'preference-import-report.json';
const TERMINAL_FAILURE_STATUSES = new Set([
  PreferenceImportStatus.CompletedWithErrors,
  PreferenceImportStatus.Failed,
  PreferenceImportStatus.Cancelled,
]);

/**
 * Escape one CSV field. Quote only when the value needs it.
 *
 * @param value - Raw cell value
 * @returns The serialized field
 */
function escapeCsvField(value: string): string {
  if (!/[",\r\n]/.test(value)) {
    return value;
  }
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * Serialize a header row plus data rows into one part CSV text.
 *
 * @param headers - Column names in file order
 * @param rows - Data rows
 * @returns CSV text ending with a newline
 */
function buildPartCsv(headers: string[], rows: Record<string, string>[]): string {
  const lines = [headers.map(escapeCsvField).join(',')];
  for (const row of rows) {
    lines.push(headers.map((header) => escapeCsvField(row[header] ?? '')).join(','));
  }
  return `${lines.join('\n')}\n`;
}

/**
 * Remove trailing slashes so base URL joins never double up.
 *
 * @param url - Base URL
 * @returns Trimmed URL
 */
function trimTrailingSlashes(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * Read a response body as JSON without throwing on empty bodies.
 *
 * @param response - Fetch response
 * @returns Parsed JSON, or undefined when the body is not JSON
 */
async function readJsonSafe(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/**
 * Describe a failed HTTP response in one line.
 *
 * @param response - Fetch response
 * @returns Status and a short body snippet
 */
async function describeHttpFailure(response: Response): Promise<string> {
  let body = '';
  try {
    body = (await response.text()).slice(0, 500);
  } catch {
    body = '';
  }
  return `HTTP ${response.status}${body ? `: ${body}` : ''}`;
}

/**
 * Running validation totals across every chunk.
 */
interface ValidationAccumulator {
  rowCount: number;
  issueCount: number;
  byCode: Record<string, number>;
  unmappedValues: { column: string; value: string }[];
  unmappedKeys: Set<string>;
  columnsWithIssues: string[];
  columnsSeen: Set<string>;
  issues: PreferenceImportValidationIssue[];
  headerIssuesRecorded: boolean;
}

/**
 * Create an empty validation accumulator.
 *
 * @returns Fresh accumulator
 */
function createAccumulator(): ValidationAccumulator {
  return {
    rowCount: 0,
    issueCount: 0,
    byCode: {},
    unmappedValues: [],
    unmappedKeys: new Set(),
    columnsWithIssues: [],
    columnsSeen: new Set(),
    issues: [],
    headerIssuesRecorded: false,
  };
}

/**
 * Record one adjusted issue into the accumulator.
 *
 * @param acc - Running totals
 * @param issue - Issue with its final row number
 */
function recordIssue(acc: ValidationAccumulator, issue: PreferenceImportValidationIssue): void {
  acc.issueCount += 1;
  acc.byCode[issue.code] = (acc.byCode[issue.code] ?? 0) + 1;
  if (issue.column !== undefined && !acc.columnsSeen.has(issue.column)) {
    acc.columnsSeen.add(issue.column);
    acc.columnsWithIssues.push(issue.column);
  }
  if (acc.issues.length < MAX_STORED_ISSUES) {
    acc.issues.push(issue);
  }
}

/**
 * Merge one chunk validation result. Header level issues count once.
 *
 * @param acc - Running totals
 * @param result - Chunk result with uncapped stored issues
 * @param rowOffset - Rows before this chunk (rowNumber 0 stays 0)
 */
function mergeChunkResult(
  acc: ValidationAccumulator,
  result: ReturnType<typeof validatePreferenceCsvRowsAgainstConfig>,
  rowOffset: number,
): void {
  acc.rowCount += result.summary.rowCount;
  for (const issue of result.issues) {
    if (issue.rowNumber === 0 && acc.headerIssuesRecorded) {
      continue;
    }
    recordIssue(
      acc,
      issue.rowNumber === 0 ? issue : { ...issue, rowNumber: issue.rowNumber + rowOffset },
    );
  }
  for (const unmapped of result.summary.unmappedValues) {
    const key = `${unmapped.column}\u0000${unmapped.value}`;
    if (!acc.unmappedKeys.has(key)) {
      acc.unmappedKeys.add(key);
      acc.unmappedValues.push(unmapped);
    }
  }
  acc.headerIssuesRecorded = true;
}

/**
 * Check only the header row of a file with zero data rows.
 *
 * @param acc - Running totals to fill
 * @param headers - Captured file headers
 * @param config - Import config
 */
function recordHeaderOnlyIssues(
  acc: ValidationAccumulator,
  headers: string[],
  config: PreferenceImportConfig,
): void {
  const headerSet = new Set(headers);
  const identifierColumns = Object.keys(config.columnToIdentifier);
  const identifierSet = new Set(identifierColumns);
  for (const column of identifierColumns) {
    if (!headerSet.has(column)) {
      recordIssue(acc, {
        rowNumber: 0,
        column,
        code: PreferenceImportValidationIssueCode.MissingIdentifier,
        message: `Identifier column "${column}" is missing from the file header.`,
      });
    }
  }
  const metadataColumns = Object.keys(config.columnToMetadata ?? {});
  const singleColumns = [
    config.timestampColumn,
    config.localeColumn,
    config.birthDateColumn,
  ].filter((column): column is string => typeof column === 'string');
  for (const column of [
    ...Object.keys(config.columnToPurposeName),
    ...metadataColumns,
    ...singleColumns,
  ]) {
    if (!identifierSet.has(column) && !headerSet.has(column)) {
      recordIssue(acc, {
        rowNumber: 0,
        column,
        code: PreferenceImportValidationIssueCode.MissingColumn,
        message: `Column "${column}" is mapped in the config but missing from the file header.`,
      });
    }
  }
  const explained = new Set<string>([
    ...identifierColumns,
    ...Object.keys(config.columnToPurposeName),
    ...metadataColumns,
    ...(config.columnsToIgnore ?? []),
    ...singleColumns,
  ]);
  for (const header of headers) {
    if (!explained.has(header)) {
      recordIssue(acc, {
        rowNumber: 0,
        column: header,
        code: PreferenceImportValidationIssueCode.UnmappedColumn,
        message: `Column "${header}" has no mapping in the config.`,
      });
    }
  }
  acc.headerIssuesRecorded = true;
}

/**
 * Import one preference CSV. Profiles the first rows, validates each chunk
 * locally, uploads parts to Sombra in sequence, then completes the import.
 *
 * @param flags - CLI options for the run
 * @param deps - Injected network and filesystem seams (tests pass fakes)
 * @returns Promise that resolves on success
 */
export async function importPreferences(
  this: LocalContext,
  flags: ImportPreferencesCommandFlags,
  deps: Partial<ImportPreferencesDeps> = {},
): Promise<void> {
  const { auth, sombraAuth, transcendUrl, file, configFile, configId } = flags;
  const { dryRun, wait, pollIntervalSeconds, timeoutMinutes, reportFile } = flags;

  const fetchFn = deps.fetchFn ?? fetch;
  const sleepFn =
    deps.sleepFn ??
    ((milliseconds: number) =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, milliseconds);
      }));
  const readFile =
    deps.readFile ?? ((filePath: string) => this.fs.promises.readFile(filePath, 'utf8'));
  const writeFile =
    deps.writeFile ??
    ((filePath: string, contents: string) =>
      this.fs.promises.writeFile(filePath, contents, 'utf8'));
  const createReadStream =
    deps.createReadStream ?? ((filePath: string) => this.fs.createReadStream(filePath));
  const statFile = deps.statFile ?? (async (filePath: string) => this.fs.promises.stat(filePath));
  const resolveSombraBaseUrl =
    deps.resolveSombraBaseUrl ??
    (async ({
      sombraUrl,
    }: {
      transcendUrl: string;
      auth: string;
      sombraAuth?: string;
      sombraUrl?: string;
    }) => {
      if (sombraUrl) {
        return trimTrailingSlashes(sombraUrl);
      }
      const instance = await createSombraGotInstance(trimTrailingSlashes(transcendUrl), auth, {
        logger: this.logger,
        sombraApiKey: sombraAuth,
      });
      const prefixUrl = instance.defaults.options.prefixUrl;
      if (!prefixUrl) {
        throw new Error(
          'Could not resolve the Sombra URL for this organization. Set SOMBRA_URL to override.',
        );
      }
      return trimTrailingSlashes(String(prefixUrl));
    });

  const exit = (code: number): never => {
    this.process.exit(code);
    return undefined as never;
  };
  const fail = (code: number, message: string): never => {
    this.logger.error(colors.red(message));
    return exit(code);
  };

  doneInputValidation(this.process);

  if (configFile && configId) {
    fail(2, 'Pass only one of --configFile or --configId, not both.');
  }
  if (!configFile && !configId) {
    fail(2, 'Pass one of --configFile or --configId.');
  }
  if (timeoutMinutes !== undefined && !wait) {
    this.logger.warn(colors.yellow('--timeoutMinutes has no effect without --wait.'));
  }

  const baseUrl = trimTrailingSlashes(transcendUrl);
  const authHeader = { Authorization: `Bearer ${auth}` };

  let byteSize!: number;
  try {
    byteSize = (await statFile(file)).size;
  } catch (error) {
    fail(
      2,
      `Could not stat file "${file}": ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (byteSize > MAX_FILE_BYTES) {
    fail(
      2,
      `File "${file}" is ${byteSize} bytes. The maximum import file size is ${MAX_FILE_BYTES} bytes (5 GiB).`,
    );
  }

  let config: PreferenceImportConfig | undefined;
  if (configFile) {
    let rawConfig!: string;
    try {
      rawConfig = await readFile(configFile);
    } catch (error) {
      fail(
        2,
        `Could not read config file "${configFile}": ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    let parsedConfig!: unknown;
    try {
      parsedConfig = JSON.parse(rawConfig);
    } catch (error) {
      fail(
        2,
        `Config file "${configFile}" is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    const decoded = decodePreferenceImportConfig(parsedConfig);
    if (!decoded.success) {
      fail(
        2,
        `Config file "${configFile}" is invalid:\n${decoded.errors.map((e) => `- ${e}`).join('\n')}`,
      );
    }
    config = decoded.success ? decoded.data : undefined;
  }
  if (configId && !config) {
    this.logger.warn(
      colors.yellow(
        'No local config given. Skipping local validation. The server validates each part.',
      ),
    );
  }

  const parts: PartReport[] = [];
  const acc = createAccumulator();
  let importId: string | undefined;
  let sombraBaseUrl: string | undefined;
  let needsInput = false;

  const uploadPart = async (partCsv: string, partNumber: number): Promise<PartUploadResponse> => {
    // Parts upload sequentially in v1. Uploads stay sequential so part
    // order and retry state remain simple. Concurrency can come later.
    for (let attempt = 0; attempt < MAX_PART_ATTEMPTS; attempt += 1) {
      let response: Response;
      try {
        response = await fetchFn(`${sombraBaseUrl!}/v1/preference-import/part`, {
          method: 'POST',
          headers: {
            ...authHeader,
            ...(sombraAuth ? { 'X-Sombra-Authorization': `Bearer ${sombraAuth}` } : {}),
            'x-transcend-import-id': importId!,
            'x-transcend-part-number': String(partNumber),
            'Content-Type': 'text/csv',
          },
          body: partCsv,
        });
      } catch (error) {
        if (attempt + 1 >= MAX_PART_ATTEMPTS) {
          throw new Error(
            `Part ${partNumber} upload failed after ${MAX_PART_ATTEMPTS} attempts: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
        await sleepFn(1000 * 2 ** attempt);
        continue;
      }
      if (response.ok) {
        return (await readJsonSafe(response)) as PartUploadResponse;
      }
      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt + 1 >= MAX_PART_ATTEMPTS) {
        throw new Error(`Part ${partNumber} upload failed: ${await describeHttpFailure(response)}`);
      }
      await sleepFn(1000 * 2 ** attempt);
    }
    throw new Error(`Part ${partNumber} upload failed after ${MAX_PART_ATTEMPTS} attempts.`);
  };

  if (!dryRun) {
    // Resolve the Sombra URL once, before creating the import, so a
    // misconfigured org fails fast instead of orphaning the import and
    // every part upload avoids a redundant organization lookup.
    try {
      sombraBaseUrl = await resolveSombraBaseUrl({
        transcendUrl: baseUrl,
        auth,
        sombraAuth,
        sombraUrl: this.process.env.SOMBRA_URL,
      });
    } catch (error) {
      fail(
        2,
        `Could not resolve the Sombra URL: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    const createBody: Record<string, unknown> = {
      fileName: path.basename(file),
      byteSize,
      source: 'cli',
    };
    if (configId) {
      createBody.configId = configId;
    } else {
      createBody.config = config;
    }
    let createResponse!: Response;
    try {
      createResponse = await fetchFn(`${baseUrl}/v1/preference-imports`, {
        method: 'POST',
        headers: { ...authHeader, 'Content-Type': 'application/json' },
        body: JSON.stringify(createBody),
      });
    } catch (error) {
      fail(
        2,
        `Failed to create the import: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    if (!createResponse.ok) {
      fail(2, `Failed to create the import: ${await describeHttpFailure(createResponse)}`);
    }
    const created = (await readJsonSafe(createResponse)) as { importId?: string } | undefined;
    const createdImportId = created?.importId;
    if (!createdImportId) {
      fail(2, 'Failed to create the import: response did not include an importId.');
    }
    importId = createdImportId ?? '';
    this.logger.info(
      colors.green(
        `Created import ${importId} for file ${path.basename(file)} (${byteSize} bytes).`,
      ),
    );
  }

  let headers: string[] = [];
  const profileRows: Record<string, string>[] = [];
  let chunk: Record<string, string>[] = [];
  let totalRows = 0;
  let partCount = 0;

  const processChunk = async (chunkRows: Record<string, string>[]): Promise<void> => {
    partCount += 1;
    const firstRowNumber = totalRows - chunkRows.length + 1;
    if (config && chunkRows.length > 0) {
      const result = validatePreferenceCsvRowsAgainstConfig(chunkRows, config, {
        maxIssues: Number.MAX_SAFE_INTEGER,
      });
      mergeChunkResult(acc, result, firstRowNumber - 1);
    }
    if (dryRun) {
      parts.push({ partNumber: partCount, rowCount: chunkRows.length, firstRowNumber });
      return;
    }
    let partResponse!: PartUploadResponse;
    try {
      partResponse = await uploadPart(buildPartCsv(headers, chunkRows), partCount);
    } catch (error) {
      fail(
        2,
        `${error instanceof Error ? error.message : String(error)} Import ${importId} still exists on the server. Fix the problem and re-run with a corrected file.`,
      );
    }
    const partNeedsInput = partResponse.needsInput === true;
    if (partNeedsInput) {
      needsInput = true;
    }
    parts.push({
      partNumber: partCount,
      rowCount: chunkRows.length,
      firstRowNumber,
      needsInput: partNeedsInput,
      validationSummary: partResponse.validationSummary,
    });
    this.logger.info(
      colors.green(
        `Uploaded part ${partCount} (${chunkRows.length} rows)${partNeedsInput ? ' (needs input)' : ''}.`,
      ),
    );
  };

  const parser = createReadStream(file).pipe(
    csvParse({
      columns: (header: string[]) => {
        headers = [...header];
        return header;
      },
      skip_empty_lines: true,
    }),
  );
  try {
    for await (const row of parser as unknown as AsyncIterable<Record<string, string>>) {
      if (profileRows.length < PROFILE_ROW_LIMIT) {
        profileRows.push(row);
      }
      chunk.push(row);
      totalRows += 1;
      if (chunk.length >= ROWS_PER_PART) {
        const fullChunk = chunk;
        chunk = [];
        await processChunk(fullChunk);
      }
    }
  } catch (error) {
    fail(
      2,
      `Failed to read CSV file "${file}": ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (headers.length === 0) {
    fail(2, `File "${file}" is empty or has no header row.`);
  }
  if (chunk.length > 0) {
    await processChunk(chunk);
  } else if (totalRows === 0) {
    if (config) {
      recordHeaderOnlyIssues(acc, headers, config);
    }
    await processChunk([]);
  }

  const profile: PreferenceCsvProfile = profilePreferenceCsvRows(profileRows);
  this.logger.info(
    colors.green(
      `Profiled ${profile.headers.length} columns over ${totalRows} rows. ` +
        `Columns: ${profile.headers.join(', ')}`,
    ),
  );

  const validation = config
    ? {
        rowCount: acc.rowCount,
        issueCount: acc.issueCount,
        byCode: acc.byCode,
        unmappedValues: acc.unmappedValues,
        columnsWithIssues: acc.columnsWithIssues,
        issues: acc.issues,
      }
    : null;

  const writeReport = async (status?: string): Promise<void> => {
    const report = {
      file,
      byteSize,
      profile,
      validation,
      validationSkipped: validation === null,
      parts,
      importId,
      status,
      needsInput: needsInput || status === PreferenceImportStatus.NeedsInput,
      valid: validation === null ? !needsInput : acc.issueCount === 0 && !needsInput,
    };
    const reportPath = reportFile ?? path.join(this.process.cwd(), DEFAULT_REPORT_NAME);
    try {
      await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    } catch (error) {
      fail(
        2,
        `Failed to write report to "${reportPath}": ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    this.logger.info(colors.green(`Wrote validation report to ${reportPath}.`));
  };

  if (dryRun) {
    const valid = validation === null ? true : acc.issueCount === 0;
    await writeReport();
    if (valid) {
      this.logger.info(
        colors.green(
          validation === null
            ? 'Dry run passed. No local config was given, so only the profile was checked.'
            : `Dry run passed. All ${totalRows} rows validate against the config.`,
        ),
      );
      return;
    }
    this.logger.error(
      colors.red(
        `Dry run failed with ${acc.issueCount} validation issue(s). See the report for details.`,
      ),
    );
    exit(2);
  }

  let completeStatus: PreferenceImportStatus | undefined;
  {
    let completeResponse!: Response;
    try {
      completeResponse = await fetchFn(`${baseUrl}/v1/preference-imports/${importId}/complete`, {
        method: 'POST',
        headers: { ...authHeader, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
    } catch (error) {
      fail(
        2,
        `Failed to complete import ${importId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    if (!completeResponse.ok) {
      fail(
        2,
        `Failed to complete import ${importId}: ${await describeHttpFailure(completeResponse)}`,
      );
    }
    const completed = (await readJsonSafe(completeResponse)) as
      | { status?: PreferenceImportStatus }
      | undefined;
    completeStatus = completed?.status;
  }

  if (needsInput || completeStatus === PreferenceImportStatus.NeedsInput) {
    needsInput = true;
    await writeReport(completeStatus ?? PreferenceImportStatus.NeedsInput);
    fail(
      2,
      `Import ${importId} needs input. Nothing was written. ` +
        'Fix the config in the dashboard or re-run with a corrected --configFile. ' +
        'See the report for the validation issues.',
    );
  }

  if (!wait) {
    this.logger.info(
      colors.green(
        `Import ${importId} is ${completeStatus ?? PreferenceImportStatus.Ready}. ` +
          'Track progress in the Transcend dashboard Imports page.',
      ),
    );
    if (reportFile) {
      await writeReport(completeStatus);
    }
    return;
  }

  const deadline = timeoutMinutes !== undefined ? Date.now() + timeoutMinutes * 60_000 : undefined;
  for (;;) {
    let statusBody:
      | {
          status?: PreferenceImportStatus;
          totalRows?: number;
          succeededRows?: number;
          failedRows?: number;
          skippedRows?: number;
        }
      | undefined;
    try {
      const statusResponse = await fetchFn(`${baseUrl}/v1/preference-imports/${importId}`, {
        method: 'GET',
        headers: authHeader,
      });
      if (!statusResponse.ok) {
        this.logger.warn(
          colors.yellow(`Status check failed: ${await describeHttpFailure(statusResponse)}`),
        );
      } else {
        statusBody = (await readJsonSafe(statusResponse)) as typeof statusBody;
      }
    } catch (error) {
      this.logger.warn(
        colors.yellow(
          `Status check failed: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
    }

    if (statusBody?.status) {
      const { status } = statusBody;
      this.logger.info(
        colors.green(
          `Import ${importId}: ${status} ` +
            `(succeeded ${statusBody.succeededRows ?? 0}, failed ${statusBody.failedRows ?? 0}, ` +
            `skipped ${statusBody.skippedRows ?? 0} of ${statusBody.totalRows ?? totalRows}).`,
        ),
      );
      if (status === PreferenceImportStatus.Completed) {
        this.logger.info(colors.green(`Import ${importId} completed.`));
        if (reportFile) {
          await writeReport(status);
        }
        return;
      }
      if (TERMINAL_FAILURE_STATUSES.has(status)) {
        await writeReport(status);
        fail(4, `Import ${importId} ended with status ${status}. See the report for details.`);
      }
      if (status === PreferenceImportStatus.NeedsInput) {
        needsInput = true;
        await writeReport(status);
        fail(
          2,
          `Import ${importId} needs input. Nothing was written. ` +
            'Fix the config in the dashboard or re-run with a corrected --configFile.',
        );
      }
    }

    if (deadline !== undefined && Date.now() >= deadline) {
      fail(
        3,
        `Timed out waiting for import ${importId}. Last known status: ${statusBody?.status ?? 'unknown'}. ` +
          'Check progress in the Transcend dashboard Imports page.',
      );
    }
    await sleepFn(pollIntervalSeconds * 1000);
  }
}
