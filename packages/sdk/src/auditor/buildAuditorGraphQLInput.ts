import type {
  AuditorColorScheme,
  AuditorRegion,
  FindingClass,
  FindingSeverity,
} from '@transcend-io/privacy-types';

import type {
  StepAction,
  WebAuditorTestAssertions,
  WebAuditorTestInput,
  WebAuditorTestSchedule,
} from '../transcend-yml/codecs.js';

/** Milliseconds in one day. Schedule frequencies are whole days. */
export const ONE_DAY_MS = 86_400_000;

/** Device viewport used when a test does not set one */
export const DEFAULT_AUDITOR_DEVICE_TYPE = 'Desktop Chrome HiDPI';

/** Color scheme used when a test does not set one */
export const DEFAULT_AUDITOR_COLOR_SCHEME: AuditorColorScheme = 'light';

/** Browser steps used when a test does not set any: scroll randomly, then pause */
export const DEFAULT_AUDITOR_BROWSER_STEPS: StepAction[] = [
  { action: 'scrollRandomly' },
  { action: 'sleep', duration: 1000 },
];

/** Fields shared by the run and schedule GraphQL inputs */
export interface AuditorGraphQLRunFields {
  /** The URL to scan */
  urlToScan: string;
  /** Browser color scheme */
  colorScheme: AuditorColorScheme;
  /** Device viewport type */
  deviceType: string;
  /** Browser steps, as a JSON string */
  browserSteps: string;
  /** Whether to send the Global Privacy Control signal */
  useGPC: boolean;
  /** Region to run in, when set */
  region?: AuditorRegion;
}

/** Test assertions in the shape the server stores as a JSON string */
export interface AuditorAssertionsGql {
  /** Highest allowed failing severity */
  maxSeverity?: FindingSeverity;
  /** Finding classes that fail the test when present */
  forbiddenFindingClasses?: FindingClass[];
  /** Highest allowed failing finding count */
  maxFailedFindings?: number;
}

/**
 * Convert YAML assertions to the shape stored by the server.
 *
 * @param assertions - Assertions from transcend.yml
 * @returns The server shape, or undefined when no assertions are set
 */
export function convertAssertionsToGql(
  assertions: WebAuditorTestAssertions | undefined,
): AuditorAssertionsGql | undefined {
  if (!assertions) {
    return undefined;
  }
  return {
    ...(assertions['max-severity'] !== undefined
      ? { maxSeverity: assertions['max-severity'] }
      : {}),
    ...(assertions['forbidden-finding-classes'] !== undefined
      ? { forbiddenFindingClasses: assertions['forbidden-finding-classes'] }
      : {}),
    ...(assertions['max-failed-findings'] !== undefined
      ? { maxFailedFindings: assertions['max-failed-findings'] }
      : {}),
  };
}

/**
 * Build the GraphQL fields shared by runAuditor and the schedule mutations.
 * Applies the defaults documented on the codec when a test omits a field.
 *
 * @param test - The test definition from transcend.yml
 * @returns The shared GraphQL fields
 */
export function buildAuditorRunFields(test: WebAuditorTestInput): AuditorGraphQLRunFields {
  return {
    urlToScan: test.url,
    colorScheme: test['color-scheme'] ?? DEFAULT_AUDITOR_COLOR_SCHEME,
    deviceType: test['device-type'] ?? DEFAULT_AUDITOR_DEVICE_TYPE,
    browserSteps: JSON.stringify(test['browser-steps'] ?? DEFAULT_AUDITOR_BROWSER_STEPS),
    useGPC: test['use-gpc'] ?? false,
    ...(test.region !== undefined ? { region: test.region } : {}),
  };
}

/**
 * Build the GraphQL fields for creating or updating a schedule from a test.
 *
 * @param test - The test definition from transcend.yml
 * @param schedule - The test's schedule block
 * @returns The schedule GraphQL fields, without the title or schedule ID
 */
export function buildAuditorScheduleFields(
  test: WebAuditorTestInput,
  schedule: WebAuditorTestSchedule,
): AuditorGraphQLRunFields & {
  /** Test title */
  title: string;
  /** ISO 8601 date and time of the first scheduled run */
  scheduleStartAt: string;
  /** Run frequency in milliseconds, as a string */
  scheduleFrequency: string;
  /** Test assertions as a JSON string, when set */
  assertions?: string;
} {
  const assertions = convertAssertionsToGql(test.assertions);
  return {
    ...buildAuditorRunFields(test),
    title: test.title,
    scheduleStartAt: schedule['start-at'] ?? new Date().toISOString(),
    scheduleFrequency: String(schedule['frequency-days'] * ONE_DAY_MS),
    ...(assertions !== undefined ? { assertions: JSON.stringify(assertions) } : {}),
  };
}
