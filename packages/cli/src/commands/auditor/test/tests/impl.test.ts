import type fs from 'node:fs';

import type { WebAuditorTestRunResult } from '@transcend-io/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildContextForTest } from '../../../../lib/tests/helpers/buildContextForTest.js';
import { test as runTests, type AuditorTestCommandFlags } from '../impl.js';

const runWebAuditorTestMock = vi.hoisted(() => vi.fn());

vi.mock('@transcend-io/sdk', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@transcend-io/sdk')>();
  return {
    ...actual,
    buildTranscendGraphQLClient: vi.fn(() => ({})),
    runWebAuditorTest: runWebAuditorTestMock,
  };
});

const YAML_PATH = './transcend.yml';
const YAML = `web-auditor-tests:
  - title: Homepage
    url: https://example.com
    assertions:
      max-severity: Low
  - title: Pricing
    url: https://example.com/pricing
`;

const writtenFiles: Record<string, string> = {};

const testFs = {
  existsSync: (path: string) => path === YAML_PATH,
  readFileSync: () => YAML,
  writeFileSync: (path: string, contents: string) => {
    writtenFiles[path] = contents;
  },
} as unknown as typeof fs;

const flags = (overrides: Partial<AuditorTestCommandFlags> = {}): AuditorTestCommandFlags => ({
  auth: 'api-key',
  transcendUrl: 'https://api.transcend.io',
  file: YAML_PATH,
  concurrency: 2,
  timeoutMinutes: 10,
  ...overrides,
});

/**
 * Build a runner result for a passing or failing test.
 *
 * @param title - Test title
 * @param passed - Whether the test passed
 * @returns The runner result
 */
function buildResult(title: string, passed: boolean): WebAuditorTestRunResult {
  return {
    title,
    passed,
    runId: `run-${title.toLowerCase()}`,
    runStatus: 'Complete',
    timedOut: false,
    reasons: passed ? [] : ['Found 1 failing finding(s) with severity above Low.'],
    failingFindings: [],
    failingFindingsByClass: passed ? {} : { UnexpectedCookieStored: 1 },
    failingFindingsBySeverity: passed ? {} : { Medium: 1 },
  };
}

describe('auditor test', () => {
  beforeEach(() => {
    // The test context process inherits from the real process, so a failure
    // exit code set by one test would otherwise leak into the next one.
    process.exitCode = undefined;
    vi.clearAllMocks();
    Object.keys(writtenFiles).forEach((path) => {
      delete writtenFiles[path];
    });
    runWebAuditorTestMock.mockImplementation(async (_client: unknown, test: { title: string }) =>
      buildResult(test.title, test.title === 'Homepage'),
    );
  });

  it('exits zero and prints a PASS line with the run link when every test passes', async () => {
    runWebAuditorTestMock.mockImplementation(async (_client: unknown, test: { title: string }) =>
      buildResult(test.title, true),
    );
    const context = buildContextForTest({ fs: testFs });

    await runTests.call(context, flags());

    expect(context.process.exitCode).toBeUndefined();
    expect(context.stdout).toContain('PASS "Homepage"');
    expect(context.stdout).toContain('PASS "Pricing"');
    expect(context.stdout).toContain('https://app.transcend.io/auditor/run/run-homepage/details');
  });

  it('exits non-zero and prints the failure reasons when a test fails', async () => {
    const context = buildContextForTest({ fs: testFs });

    await runTests.call(context, flags());

    expect(context.process.exitCode).toBe(1);
    const output = `${context.stdout}${context.stderr}`;
    expect(output).toContain('PASS "Homepage"');
    expect(output).toContain('FAIL "Pricing"');
    expect(output).toContain('severity above Low');
    expect(output).toContain('1 of 2 Web Auditor test(s) failed.');
  });

  it('exits non-zero when a test errors, and still runs the others', async () => {
    runWebAuditorTestMock.mockImplementation(async (_client: unknown, test: { title: string }) => {
      if (test.title === 'Pricing') {
        throw new Error('runAuditor exploded');
      }
      return buildResult(test.title, true);
    });
    const context = buildContextForTest({ fs: testFs });

    await runTests.call(context, flags());

    expect(context.process.exitCode).toBe(1);
    const output = `${context.stdout}${context.stderr}`;
    expect(output).toContain('PASS "Homepage"');
    expect(output).toContain('FAIL "Pricing"');
    expect(output).toContain('Failed to run test: runAuditor exploded');
  });

  it('only runs the titled tests when --title is passed', async () => {
    const context = buildContextForTest({ fs: testFs });

    await runTests.call(context, flags({ title: ['Homepage'] }));

    expect(runWebAuditorTestMock).toHaveBeenCalledTimes(1);
    expect(runWebAuditorTestMock.mock.calls[0]?.[1]).toMatchObject({ title: 'Homepage' });
    expect(context.process.exitCode).toBeUndefined();
  });

  it('throws when a titled test does not exist', async () => {
    const context = buildContextForTest({ fs: testFs });

    await expect(runTests.call(context, flags({ title: ['Does not exist'] }))).rejects.toThrow(
      'No Web Auditor test with title "Does not exist"',
    );
    expect(runWebAuditorTestMock).not.toHaveBeenCalled();
  });

  it('writes a JSON report with per-test outcomes when --reportFile is passed', async () => {
    const context = buildContextForTest({ fs: testFs });

    await runTests.call(context, flags({ reportFile: './report.json' }));

    expect(context.process.exitCode).toBe(1);
    const report = JSON.parse(writtenFiles['./report.json']!) as {
      title: string;
      passed: boolean;
      runId?: string;
      runUrl?: string;
      reasons: string[];
      failingFindingsByClass: Record<string, number>;
      failingFindingsBySeverity: Record<string, number>;
    }[];
    expect(report).toHaveLength(2);
    expect(report[0]).toMatchObject({
      title: 'Homepage',
      passed: true,
      runId: 'run-homepage',
      runUrl: 'https://app.transcend.io/auditor/run/run-homepage/details',
      failingFindingsByClass: {},
    });
    expect(report[1]).toMatchObject({
      title: 'Pricing',
      passed: false,
      runId: 'run-pricing',
      failingFindingsByClass: { UnexpectedCookieStored: 1 },
      failingFindingsBySeverity: { Medium: 1 },
    });
    expect(report[1]?.reasons.join('; ')).toContain('severity above Low');
  });
});
