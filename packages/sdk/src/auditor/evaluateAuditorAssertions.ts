import {
  FindingSeverity,
  type AuditorRunStatus,
  type FindingClass,
} from '@transcend-io/privacy-types';

import type { WebAuditorTestAssertions } from '../transcend-yml/codecs.js';

/** A failing finding, reduced to the fields assertions check */
export interface EvaluatableAuditorFinding {
  /** The broad category of the finding */
  class: FindingClass;
  /** Severity of the finding */
  severity: FindingSeverity;
}

/** Result of checking a run's failing findings against a test's assertions */
export interface AuditorAssertionEvaluation {
  /** True when the run completed and no assertion was violated */
  passed: boolean;
  /** Every reason the test failed, in plain language */
  reasons: string[];
}

const SEVERITY_ORDER: Record<FindingSeverity, number> = {
  [FindingSeverity.Informational]: 0,
  [FindingSeverity.Low]: 1,
  [FindingSeverity.Medium]: 2,
  [FindingSeverity.High]: 3,
  [FindingSeverity.Critical]: 4,
};

/**
 * Check a Web Auditor run against a test's assertions.
 * A run that errors, is skipped, or times out always fails.
 * A completed run with no assertions always passes.
 * A finding at exactly `max-severity` passes; only more severe findings fail.
 *
 * @param input - The failing findings and the assertions to check them against
 * @returns Whether the test passed, and the reasons it failed when it did not
 */
export function evaluateAuditorAssertions(input: {
  /** Failing findings from the run */
  findings: readonly EvaluatableAuditorFinding[];
  /** Assertions from the test definition */
  assertions?: WebAuditorTestAssertions;
  /** Final status of the run, when known */
  runStatus?: AuditorRunStatus;
  /** Why the run failed, when the server reported one */
  errorMessage?: string | null;
  /** True when polling stopped before the run reached a final status */
  timedOut?: boolean;
}): AuditorAssertionEvaluation {
  const { findings, assertions, runStatus, errorMessage, timedOut } = input;
  const reasons: string[] = [];

  if (timedOut) {
    reasons.push('Run timed out before completing.');
  }
  if (runStatus === 'Error') {
    reasons.push(`Run failed with status Error${errorMessage ? `: ${errorMessage}` : '.'}`);
  }
  if (runStatus === 'Skipped') {
    reasons.push('Run was skipped before completing.');
  }

  if (assertions) {
    const { 'max-severity': maxSeverity } = assertions;
    if (maxSeverity !== undefined) {
      const aboveMax = findings.filter(
        (finding) => SEVERITY_ORDER[finding.severity] > SEVERITY_ORDER[maxSeverity],
      );
      if (aboveMax.length > 0) {
        const worst = aboveMax.reduce(
          (worstSeverity, finding) =>
            SEVERITY_ORDER[finding.severity] > SEVERITY_ORDER[worstSeverity]
              ? finding.severity
              : worstSeverity,
          aboveMax[0]!.severity,
        );
        reasons.push(
          `Found ${aboveMax.length} failing finding(s) with severity above ${maxSeverity} (worst: ${worst}).`,
        );
      }
    }

    const forbiddenClasses = assertions['forbidden-finding-classes'] ?? [];
    forbiddenClasses.forEach((forbiddenClass) => {
      const count = findings.filter((finding) => finding.class === forbiddenClass).length;
      if (count > 0) {
        reasons.push(`Found ${count} failing finding(s) with forbidden class ${forbiddenClass}.`);
      }
    });

    const maxFailedFindings = assertions['max-failed-findings'];
    if (maxFailedFindings !== undefined && findings.length > maxFailedFindings) {
      reasons.push(
        `Found ${findings.length} failing finding(s), which exceeds the maximum of ${maxFailedFindings}.`,
      );
    }
  }

  return {
    passed: reasons.length === 0,
    reasons,
  };
}
