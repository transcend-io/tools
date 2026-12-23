import {
  buildTranscendGraphQLClient,
  parseTranscendYaml,
  runWebAuditorTest,
  type WebAuditorTestRunResult,
} from '@transcend-io/sdk';
import colors from 'colors';

import { ADMIN_DASH } from '../../../constants.js';
import type { LocalContext } from '../../../context.js';
import { validateTranscendAuth } from '../../../lib/api-keys/index.js';
import { doneInputValidation } from '../../../lib/cli/done-input-validation.js';

/** Flags accepted by `transcend auditor test`. */
export interface AuditorTestCommandFlags {
  /** Transcend API key */
  auth: string;
  /** Transcend backend URL */
  transcendUrl: string;
  /** Path to the YAML file that defines the tests */
  file: string;
  /** Titles of tests to run. Runs every test when omitted. */
  title?: string[];
  /** How many tests may run at the same time */
  concurrency: number;
  /** How long to wait for one run to finish, in minutes */
  timeoutMinutes: number;
  /** Write a JSON report of the results to this path */
  reportFile?: string;
}

/** One test's outcome, as printed and written to the report file */
export interface AuditorTestReportEntry {
  /** Title of the test */
  title: string;
  /** Whether the test passed */
  passed: boolean;
  /** ID of the server run, when the run started */
  runId?: string;
  /** Link to the run in the Admin Dashboard, when the run started */
  runUrl?: string;
  /** Why the test failed, when it did */
  reasons: string[];
  /** Failing finding counts keyed by finding class */
  failingFindingsByClass: WebAuditorTestRunResult['failingFindingsByClass'];
  /** Failing finding counts keyed by finding severity */
  failingFindingsBySeverity: WebAuditorTestRunResult['failingFindingsBySeverity'];
  /** True when polling stopped at the timeout before a final status */
  timedOut: boolean;
}

/**
 * Build the dashboard link for a run.
 *
 * @param runId - ID of the run
 * @returns The run link
 */
function buildRunUrl(runId: string): string {
  return `${ADMIN_DASH}/auditor/run/${runId}/details`;
}

/**
 * Run the Web Auditor tests defined in a transcend.yml file.
 * Prints one summary line per test. Sets a non-zero exit code when any test
 * fails or errors. Throws before running anything when the file or the
 * selected titles are invalid.
 *
 * @param this - CLI context
 * @param flags - Command flags
 */
export async function test(this: LocalContext, flags: AuditorTestCommandFlags): Promise<void> {
  doneInputValidation(this.process);

  const {
    auth,
    transcendUrl,
    file,
    title: titleFilter,
    concurrency,
    timeoutMinutes,
    reportFile,
  } = flags;

  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error('--concurrency must be a positive whole number.');
  }
  if (!Number.isFinite(timeoutMinutes) || timeoutMinutes <= 0) {
    throw new Error('--timeoutMinutes must be a positive number.');
  }

  const apiKeyOrList = validateTranscendAuth(auth, this);
  if (typeof apiKeyOrList !== 'string') {
    throw new Error(
      'Pass a single API key with --auth. A list of API keys cannot run Web Auditor tests against one organization at a time here.',
    );
  }

  if (!this.fs.existsSync(file)) {
    throw new Error(
      `The file path does not exist on disk: ${file}. You can specify the filepath using --file=./transcend.yml`,
    );
  }
  const input = parseTranscendYaml(this.fs.readFileSync(file, 'utf8'), {}, file);
  const tests = input['web-auditor-tests'] ?? [];
  if (tests.length === 0) {
    throw new Error(`No web-auditor-tests are defined in ${file}. Add at least one entry to run.`);
  }

  const titles = tests.map((test) => test.title);
  const duplicateTitles = titles.filter((titleText, index) => titles.indexOf(titleText) !== index);
  if (duplicateTitles.length > 0) {
    throw new Error(
      `Duplicate Web Auditor test titles found: ${[...new Set(duplicateTitles)].join(', ')}. Titles must be unique.`,
    );
  }

  let selectedTests = tests;
  if (titleFilter && titleFilter.length > 0) {
    const missingTitles = titleFilter.filter((titleText) => !titles.includes(titleText));
    if (missingTitles.length > 0) {
      throw new Error(
        `No Web Auditor test with title ${missingTitles.map((titleText) => `"${titleText}"`).join(', ')} exists in ${file}. Defined titles: ${titles.join(', ')}.`,
      );
    }
    selectedTests = tests.filter((test) => titleFilter.includes(test.title));
  }

  const client = buildTranscendGraphQLClient(transcendUrl, apiKeyOrList);
  const timeoutMs = Math.round(timeoutMinutes * 60 * 1000);
  const results: AuditorTestReportEntry[] = [];

  const runOne = async (test: (typeof selectedTests)[number]): Promise<AuditorTestReportEntry> => {
    let entry: AuditorTestReportEntry;
    try {
      const result = await runWebAuditorTest(client, test, {
        logger: this.logger,
        timeoutMs,
      });
      entry = {
        title: result.title,
        passed: result.passed,
        runId: result.runId,
        runUrl: result.runId ? buildRunUrl(result.runId) : undefined,
        reasons: result.reasons,
        failingFindingsByClass: result.failingFindingsByClass,
        failingFindingsBySeverity: result.failingFindingsBySeverity,
        timedOut: result.timedOut,
      };
    } catch (err) {
      entry = {
        title: test.title,
        passed: false,
        reasons: [`Failed to run test: ${(err as Error).message}`],
        failingFindingsByClass: {},
        failingFindingsBySeverity: {},
        timedOut: false,
      };
    }
    const summary = `${entry.passed ? colors.green('PASS') : colors.red('FAIL')} "${entry.title}"${
      entry.runUrl ? ` ${entry.runUrl}` : ''
    }${entry.reasons.length > 0 ? ` - ${entry.reasons.join('; ')}` : ''}`;
    if (entry.passed) {
      this.logger.info(summary);
    } else {
      this.logger.error(summary);
    }
    return entry;
  };

  for (let index = 0; index < selectedTests.length; index += concurrency) {
    const chunk = selectedTests.slice(index, index + concurrency);
    const chunkResults = await Promise.all(chunk.map((test) => runOne(test)));
    results.push(...chunkResults);
  }

  if (reportFile) {
    this.fs.writeFileSync(reportFile, `${JSON.stringify(results, null, 2)}\n`);
    this.logger.info(`Wrote Web Auditor test report to "${reportFile}".`);
  }

  const failedCount = results.filter((result) => !result.passed).length;
  if (failedCount > 0) {
    this.logger.error(`${failedCount} of ${results.length} Web Auditor test(s) failed.`);
    this.process.exitCode = 1;
  }
}
