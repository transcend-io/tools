import type { FindingClass } from '@transcend-io/privacy-types';
import type { Logger } from '@transcend-io/utils';

import type { WebAuditorTestAssertions, WebAuditorTestInput } from '../transcend-yml/codecs.js';

/** Finding classes that only produce results when consent-site-checks is true */
export const SITE_CHECK_ONLY_FINDING_CLASSES: ReadonlySet<FindingClass> = new Set([
  'TrackerNeedsReview',
  'PreConsentTracking',
  'PermissiveDefault',
  'RegimeMismatch',
  'AirgapLoadOrder',
  'ReportOnlyMode',
  'UnregulatableTracker',
]);

/**
 * Log a warning when a test forbids site-check-only classes without opting in.
 *
 * @param test - Web Auditor test from transcend.yml
 * @param logger - Logger instance
 */
export function warnSiteCheckAssertionMismatch(
  test: WebAuditorTestInput,
  logger: Logger,
): void {
  if (test['consent-site-checks']) {
    return;
  }
  const forbidden = test.assertions?.['forbidden-finding-classes'];
  if (!forbidden?.length) {
    return;
  }
  const mismatched = forbidden.filter((findingClass) =>
    SITE_CHECK_ONLY_FINDING_CLASSES.has(findingClass),
  );
  if (mismatched.length === 0) {
    return;
  }
  logger.warn(
    `Web Auditor test "${test.title}" forbids ${mismatched.join(', ')} but consent-site-checks is not true. Those assertions cannot fail until site checks are enabled.`,
  );
}