import { FindingClass, FindingSeverity, type AuditorRunStatus } from '@transcend-io/privacy-types';
import type { GraphQLClient } from 'graphql-request';
import { describe, expect, it } from 'vitest';

import type { WebAuditorTestInput } from '../../transcend-yml/codecs.js';
import type { TranscendAuditorFindingGql } from '../gqls/auditorRuns.js';
import { runWebAuditorTest } from '../runWebAuditorTest.js';

/**
 * Build a failing finding
 *
 * @param index - Index used to make the finding ID unique
 * @param findingClass - The finding class
 * @param severity - The finding severity
 * @returns The finding
 */
function buildFinding(
  index: number,
  findingClass: FindingClass,
  severity: FindingSeverity,
): TranscendAuditorFindingGql {
  return {
    id: `finding-${index}`,
    class: findingClass,
    severity,
    passed: false,
    message: `Finding ${index}`,
  };
}

/**
 * Build a GraphQL client that walks a run through preset statuses.
 * The last status repeats once the list runs out.
 *
 * @param options - Fake run behavior
 * @returns The fake client and the recorded runAuditor input
 */
function buildFakeClient(options: {
  /** Statuses returned by successive polls */
  statuses: AuditorRunStatus[];
  /** Error message reported on the run */
  errorMessage?: string;
  /** Failing findings returned by the findings query */
  findings?: TranscendAuditorFindingGql[];
}): {
  /** The client */
  client: GraphQLClient;
  /** Inputs recorded from runAuditor calls */
  runInputs: Record<string, unknown>[];
} {
  const runInputs: Record<string, unknown>[] = [];
  let pollCount = 0;
  const findings = options.findings ?? [];
  const request = async (document: unknown, variables: unknown): Promise<unknown> => {
    const doc = String(document);
    if (doc.includes('TranscendCliRunAuditor')) {
      const vars = variables as { input: Record<string, unknown> };
      runInputs.push(vars.input);
      return { runAuditor: { results: { runId: 'run-1' } } };
    }
    if (doc.includes('TranscendCliAuditorRun')) {
      const status =
        options.statuses[Math.min(pollCount, options.statuses.length - 1)] ?? 'Complete';
      pollCount += 1;
      return {
        auditorRun: {
          run: {
            id: 'run-1',
            status,
            errorMessage: options.errorMessage ?? null,
          },
        },
      };
    }
    if (doc.includes('TranscendCliAuditorFindings')) {
      const vars = variables as {
        first: number;
        offset: number;
        filterBy: { runId: string; passed: boolean };
      };
      expect(vars.filterBy).toEqual({ runId: 'run-1', passed: false });
      return {
        auditorFindings: {
          totalCount: findings.length,
          nodes: findings.slice(vars.offset, vars.offset + vars.first),
        },
      };
    }
    throw new Error(`Unexpected GraphQL document: ${doc}`);
  };
  return { client: { request } as unknown as GraphQLClient, runInputs };
}

/**
 * Build run options with a fake clock that advances only when the code sleeps.
 *
 * @param overrides - Extra run options
 * @returns The options and a reader for the fake clock
 */
function buildRunOptions(
  overrides: {
    /** Timeout in milliseconds */
    timeoutMs?: number;
    /** Poll interval in milliseconds */
    pollIntervalMs?: number;
  } = {},
): {
  /** Options for runWebAuditorTest */
  options: Parameters<typeof runWebAuditorTest>[2];
  /** Current fake time */
  now: () => number;
} {
  let currentTime = 0;
  return {
    options: {
      timeoutMs: overrides.timeoutMs ?? 10 * 60 * 1000,
      pollIntervalMs: overrides.pollIntervalMs ?? 100,
      sleep: async (ms: number) => {
        currentTime += ms;
      },
      now: () => currentTime,
    },
    now: () => currentTime,
  };
}

const baseTest: WebAuditorTestInput = {
  title: 'Homepage',
  url: 'https://example.com',
};

describe('runWebAuditorTest', () => {
  it('polls through Queued and Processing to Complete, then checks assertions', async () => {
    const findings = [
      buildFinding(1, FindingClass.UnexpectedCookieStored, FindingSeverity.Low),
      buildFinding(2, FindingClass.Other, FindingSeverity.Medium),
    ];
    const { client, runInputs } = buildFakeClient({
      statuses: ['Queued', 'Processing', 'Complete'],
      findings,
    });
    const { options } = buildRunOptions();

    const result = await runWebAuditorTest(
      client,
      { ...baseTest, assertions: { 'max-severity': FindingSeverity.Low } },
      options,
    );

    expect(result.title).toBe('Homepage');
    expect(result.runId).toBe('run-1');
    expect(result.runStatus).toBe('Complete');
    expect(result.timedOut).toBe(false);
    expect(result.passed).toBe(false);
    expect(result.reasons.join('; ')).toContain('above Low (worst: Medium)');
    expect(result.failingFindings).toHaveLength(2);
    expect(result.failingFindingsByClass).toEqual({
      [FindingClass.UnexpectedCookieStored]: 1,
      [FindingClass.Other]: 1,
    });
    expect(result.failingFindingsBySeverity).toEqual({ Low: 1, Medium: 1 });

    expect(runInputs).toHaveLength(1);
    expect(runInputs[0]).toMatchObject({
      urlToScan: 'https://example.com',
      colorScheme: 'light',
      deviceType: 'Desktop Chrome HiDPI',
      useGPC: false,
    });
    expect(JSON.parse(String(runInputs[0]?.browserSteps))).toEqual([
      { action: 'scrollRandomly' },
      { action: 'sleep', duration: 1000 },
    ]);
  });

  it('passes a completed run whose findings stay within the assertions', async () => {
    const { client } = buildFakeClient({
      statuses: ['Complete'],
      findings: [buildFinding(1, FindingClass.CookieMisclassified, FindingSeverity.Low)],
    });
    const { options } = buildRunOptions();

    const result = await runWebAuditorTest(
      client,
      {
        ...baseTest,
        assertions: {
          'max-severity': FindingSeverity.Low,
          'forbidden-finding-classes': [FindingClass.UnexpectedCookieStored],
          'max-failed-findings': 5,
        },
      },
      options,
    );

    expect(result.passed).toBe(true);
    expect(result.reasons).toEqual([]);
  });

  it('fetches failing findings across pages', async () => {
    const findings = Array.from({ length: 51 }, (_, index) =>
      buildFinding(index, FindingClass.Other, FindingSeverity.Informational),
    );
    const { client } = buildFakeClient({ statuses: ['Complete'], findings });
    const { options } = buildRunOptions();

    const result = await runWebAuditorTest(client, baseTest, options);

    expect(result.failingFindings).toHaveLength(51);
    expect(result.failingFindingsBySeverity).toEqual({ Informational: 51 });
    expect(result.passed).toBe(true);
  });

  it('fails with the server error message when the run errors', async () => {
    const { client } = buildFakeClient({
      statuses: ['Processing', 'Error'],
      errorMessage: 'Browser crashed',
      findings: [buildFinding(1, FindingClass.Other, FindingSeverity.Critical)],
    });
    const { options } = buildRunOptions();

    const result = await runWebAuditorTest(client, baseTest, options);

    expect(result.runStatus).toBe('Error');
    expect(result.timedOut).toBe(false);
    expect(result.passed).toBe(false);
    expect(result.reasons.join('; ')).toContain('Browser crashed');
    expect(result.failingFindings).toEqual([]);
  });

  it('times out when the run never reaches a final status', async () => {
    const { client } = buildFakeClient({ statuses: ['Processing'] });
    const { options, now } = buildRunOptions({ timeoutMs: 1000, pollIntervalMs: 100 });

    const result = await runWebAuditorTest(client, baseTest, options);

    expect(result.runId).toBe('run-1');
    expect(result.timedOut).toBe(true);
    expect(result.runStatus).toBe('Processing');
    expect(result.passed).toBe(false);
    expect(result.reasons.join('; ')).toContain('timed out');
    expect(now()).toBeGreaterThanOrEqual(1000);
  });
});
