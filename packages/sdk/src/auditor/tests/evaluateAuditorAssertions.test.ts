import { FindingClass, FindingSeverity, type AuditorRunStatus } from '@transcend-io/privacy-types';
import { describe, expect, it } from 'vitest';

import type { WebAuditorTestAssertions } from '../../transcend-yml/codecs.js';
import {
  evaluateAuditorAssertions,
  type EvaluatableAuditorFinding,
} from '../evaluateAuditorAssertions.js';

/**
 * Build a failing finding
 *
 * @param findingClass - The finding class
 * @param severity - The finding severity
 * @returns The finding
 */
function finding(findingClass: FindingClass, severity: FindingSeverity): EvaluatableAuditorFinding {
  return { class: findingClass, severity };
}

interface EvaluationCase {
  /** Case name */
  name: string;
  /** Failing findings */
  findings: EvaluatableAuditorFinding[];
  /** Assertions under test */
  assertions?: WebAuditorTestAssertions;
  /** Run status */
  runStatus?: AuditorRunStatus;
  /** Whether the run timed out */
  timedOut?: boolean;
  /** Expected pass or fail */
  passed: boolean;
  /** Substring expected in the joined reasons when failing */
  reasonIncludes?: string;
}

const cases: EvaluationCase[] = [
  {
    name: 'passes a completed run with findings and no assertions',
    findings: [finding(FindingClass.UnexpectedCookieStored, FindingSeverity.Critical)],
    runStatus: 'Complete',
    passed: true,
  },
  {
    name: 'passes a completed run with no findings',
    findings: [],
    assertions: { 'max-failed-findings': 0 },
    runStatus: 'Complete',
    passed: true,
  },
  {
    name: 'passes a finding at exactly max-severity',
    findings: [finding(FindingClass.Other, FindingSeverity.Low)],
    assertions: { 'max-severity': FindingSeverity.Low },
    runStatus: 'Complete',
    passed: true,
  },
  {
    name: 'fails a finding above max-severity',
    findings: [finding(FindingClass.Other, FindingSeverity.Medium)],
    assertions: { 'max-severity': FindingSeverity.Low },
    runStatus: 'Complete',
    passed: false,
    reasonIncludes: 'above Low (worst: Medium)',
  },
  {
    name: 'passes when no finding is in a forbidden class',
    findings: [finding(FindingClass.CookieMisclassified, FindingSeverity.High)],
    assertions: { 'forbidden-finding-classes': [FindingClass.UnexpectedCookieStored] },
    runStatus: 'Complete',
    passed: true,
  },
  {
    name: 'fails when a finding is in a forbidden class',
    findings: [
      finding(FindingClass.UnexpectedCookieStored, FindingSeverity.Informational),
      finding(FindingClass.UnexpectedCookieStored, FindingSeverity.Low),
    ],
    assertions: { 'forbidden-finding-classes': [FindingClass.UnexpectedCookieStored] },
    runStatus: 'Complete',
    passed: false,
    reasonIncludes: '2 failing finding(s) with forbidden class UnexpectedCookieStored',
  },
  {
    name: 'passes when the failing count equals max-failed-findings',
    findings: [finding(FindingClass.Other, FindingSeverity.Low)],
    assertions: { 'max-failed-findings': 1 },
    runStatus: 'Complete',
    passed: true,
  },
  {
    name: 'fails when the failing count exceeds max-failed-findings',
    findings: [
      finding(FindingClass.Other, FindingSeverity.Low),
      finding(FindingClass.Other, FindingSeverity.Low),
    ],
    assertions: { 'max-failed-findings': 1 },
    runStatus: 'Complete',
    passed: false,
    reasonIncludes: 'exceeds the maximum of 1',
  },
  {
    name: 'collects one reason per violated assertion kind',
    findings: [finding(FindingClass.UnexpectedDataFlow, FindingSeverity.Critical)],
    assertions: {
      'max-severity': FindingSeverity.High,
      'forbidden-finding-classes': [FindingClass.UnexpectedDataFlow],
      'max-failed-findings': 0,
    },
    runStatus: 'Complete',
    passed: false,
    reasonIncludes: 'forbidden class UnexpectedDataFlow',
  },
  {
    name: 'fails an Error run even with no findings and no assertions',
    findings: [],
    runStatus: 'Error',
    passed: false,
    reasonIncludes: 'status Error',
  },
  {
    name: 'fails a Skipped run',
    findings: [],
    runStatus: 'Skipped',
    passed: false,
    reasonIncludes: 'skipped',
  },
  {
    name: 'fails a timed out run',
    findings: [],
    timedOut: true,
    passed: false,
    reasonIncludes: 'timed out',
  },
];

describe('evaluateAuditorAssertions', () => {
  it.each(cases)('$name', (testCase) => {
    const result = evaluateAuditorAssertions({
      findings: testCase.findings,
      assertions: testCase.assertions,
      runStatus: testCase.runStatus,
      timedOut: testCase.timedOut,
    });
    expect(result.passed).toBe(testCase.passed);
    if (testCase.passed) {
      expect(result.reasons).toEqual([]);
    } else {
      expect(result.reasons.join('; ')).toContain(testCase.reasonIncludes);
    }
  });

  it('reports every violated rule, not just the first', () => {
    const result = evaluateAuditorAssertions({
      findings: [finding(FindingClass.UnexpectedDataFlow, FindingSeverity.Critical)],
      assertions: {
        'max-severity': FindingSeverity.High,
        'forbidden-finding-classes': [FindingClass.UnexpectedDataFlow],
        'max-failed-findings': 0,
      },
      runStatus: 'Complete',
    });
    expect(result.reasons).toHaveLength(3);
  });
});
