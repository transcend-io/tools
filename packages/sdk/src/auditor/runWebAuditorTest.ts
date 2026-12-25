import type { AuditorRunStatus, FindingClass, FindingSeverity } from '@transcend-io/privacy-types';
import { sleepPromise, type Logger } from '@transcend-io/utils';
import { GraphQLClient } from 'graphql-request';

import { makeGraphQLRequest, NOOP_LOGGER } from '../api/makeGraphQLRequest.js';
import type { WebAuditorTestInput } from '../transcend-yml/codecs.js';
import { buildAuditorRunFields } from './buildAuditorGraphQLInput.js';
import { warnSiteCheckAssertionMismatch } from './warnSiteCheckAssertionMismatch.js';
import { evaluateAuditorAssertions } from './evaluateAuditorAssertions.js';
import {
  AUDITOR_FINDINGS,
  AUDITOR_RUN,
  RUN_AUDITOR,
  type TranscendAuditorFindingGql,
  type TranscendCliAuditorFindingsResponse,
  type TranscendCliRunAuditorResponse,
  type TranscendCliAuditorRunResponse,
} from './gqls/auditorRuns.js';

const PAGE_SIZE = 50;
const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;
const INITIAL_POLL_INTERVAL_MS = 5000;
const MAX_POLL_INTERVAL_MS = 30_000;
const POLL_BACKOFF_MULTIPLIER = 1.5;

/** Outcome of running one Web Auditor test to completion */
export interface WebAuditorTestRunResult {
  /** Title of the test */
  title: string;
  /** Whether the run completed and passed every assertion */
  passed: boolean;
  /** ID of the server run, when the run started */
  runId?: string;
  /** Final status of the run, when the run reached one */
  runStatus?: AuditorRunStatus;
  /** True when polling stopped at the timeout before a final status */
  timedOut: boolean;
  /** Why the test failed, when it did */
  reasons: string[];
  /** Failing findings from the run. Empty unless the run completed. */
  failingFindings: TranscendAuditorFindingGql[];
  /** Failing finding counts keyed by finding class */
  failingFindingsByClass: Partial<Record<FindingClass, number>>;
  /** Failing finding counts keyed by finding severity */
  failingFindingsBySeverity: Partial<Record<FindingSeverity, number>>;
}

/**
 * Count failing findings by class and by severity.
 *
 * @param findings - Failing findings to count
 * @returns The counts by class and by severity
 */
function countFailingFindings(findings: TranscendAuditorFindingGql[]): {
  byClass: Partial<Record<FindingClass, number>>;
  bySeverity: Partial<Record<FindingSeverity, number>>;
} {
  const byClass: Partial<Record<FindingClass, number>> = {};
  const bySeverity: Partial<Record<FindingSeverity, number>> = {};
  findings.forEach((finding) => {
    byClass[finding.class] = (byClass[finding.class] ?? 0) + 1;
    bySeverity[finding.severity] = (bySeverity[finding.severity] ?? 0) + 1;
  });
  return { byClass, bySeverity };
}

/**
 * Fetch every failing finding for a run, following pagination.
 *
 * @param client - GraphQL client
 * @param runId - ID of the run
 * @param logger - Logger instance
 * @returns All failing findings for the run
 */
async function fetchFailingFindings(
  client: GraphQLClient,
  runId: string,
  logger: Logger,
): Promise<TranscendAuditorFindingGql[]> {
  const findings: TranscendAuditorFindingGql[] = [];
  let offset = 0;
  let shouldContinue = false;
  do {
    const {
      auditorFindings: { nodes },
    } = await makeGraphQLRequest<TranscendCliAuditorFindingsResponse>(client, AUDITOR_FINDINGS, {
      variables: {
        first: PAGE_SIZE,
        offset,
        filterBy: { runId, passed: false },
      },
      logger,
    });
    findings.push(...nodes);
    offset += PAGE_SIZE;
    shouldContinue = nodes.length === PAGE_SIZE;
  } while (shouldContinue);
  return findings;
}

/**
 * Run one Web Auditor test and wait for the run to finish.
 * Polls the run status with backoff until it completes, errors, or is skipped.
 * On completion, fetches the failing findings and checks the test's assertions.
 *
 * @param client - GraphQL client
 * @param test - The test definition from transcend.yml
 * @param options - Options
 * @returns The outcome of the test
 */
export async function runWebAuditorTest(
  client: GraphQLClient,
  test: WebAuditorTestInput,
  options: {
    /** Logger instance */
    logger?: Logger;
    /** How long to wait for the run to finish, in milliseconds. Defaults to 10 minutes. */
    timeoutMs?: number;
    /** Delay before the first status poll, in milliseconds. Defaults to 5 seconds. */
    pollIntervalMs?: number;
    /** Sleep implementation. Defaults to a real timer. */
    sleep?: (ms: number) => Promise<void>;
    /** Clock implementation. Defaults to Date.now. */
    now?: () => number;
  } = {},
): Promise<WebAuditorTestRunResult> {
  const {
    logger = NOOP_LOGGER,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    pollIntervalMs = INITIAL_POLL_INTERVAL_MS,
    sleep = sleepPromise,
    now = Date.now,
  } = options;

  warnSiteCheckAssertionMismatch(test, logger);

  const { runAuditor } = await makeGraphQLRequest<TranscendCliRunAuditorResponse>(
    client,
    RUN_AUDITOR,
    {
      variables: {
        input: buildAuditorRunFields(test),
      },
      logger,
    },
  );
  const runId = runAuditor.results.runId;
  logger.info(`Started Web Auditor run "${test.title}" (${runId}). Polling for completion...`);

  const deadline = now() + timeoutMs;
  let pollInterval = pollIntervalMs;
  let runStatus: AuditorRunStatus | undefined;
  let errorMessage: string | undefined;

  while (now() < deadline) {
    await sleep(pollInterval);
    pollInterval = Math.min(pollInterval * POLL_BACKOFF_MULTIPLIER, MAX_POLL_INTERVAL_MS);
    const { auditorRun } = await makeGraphQLRequest<TranscendCliAuditorRunResponse>(
      client,
      AUDITOR_RUN,
      {
        variables: { id: runId },
        logger,
      },
    );
    runStatus = auditorRun.run.status;
    errorMessage = auditorRun.run.errorMessage ?? undefined;
    if (runStatus === 'Complete' || runStatus === 'Error' || runStatus === 'Skipped') {
      break;
    }
  }

  const timedOut = runStatus !== 'Complete' && runStatus !== 'Error' && runStatus !== 'Skipped';
  const failingFindings =
    runStatus === 'Complete' ? await fetchFailingFindings(client, runId, logger) : [];
  const { byClass, bySeverity } = countFailingFindings(failingFindings);

  const timeoutReason = timedOut
    ? `Run timed out after ${Math.round(timeoutMs / 60000)} minute(s) before completing.`
    : undefined;
  const evaluation = evaluateAuditorAssertions({
    findings: failingFindings,
    assertions: test.assertions,
    runStatus,
    errorMessage,
    timedOut: false,
  });
  const reasons = [...(timeoutReason ? [timeoutReason] : []), ...evaluation.reasons];

  return {
    title: test.title,
    passed: reasons.length === 0,
    runId,
    ...(runStatus !== undefined ? { runStatus } : {}),
    timedOut,
    reasons,
    failingFindings,
    failingFindingsByClass: byClass,
    failingFindingsBySeverity: bySeverity,
  };
}
