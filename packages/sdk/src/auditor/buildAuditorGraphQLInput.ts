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
  WebAuditorTestLocation,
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
  /** When true, resolve the scan URL to a consent site and run site checks */
  consentSiteChecks?: boolean;
  /** Location preset JSON string for geo emulation */
  emulatedLocation?: string;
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
const LOCATION_PRESET_JSON: Record<WebAuditorTestLocation, string> = {
  'US-CA': JSON.stringify({
    country: 'US',
    countryRegion: 'CA',
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles',
  }),
  IE: JSON.stringify({
    country: 'IE',
    locale: 'en-IE',
    timezoneId: 'Europe/Dublin',
  }),
};

const LOCATION_TO_AUDITOR_REGION: Record<WebAuditorTestLocation, AuditorRegion> = {
  'US-CA': 'California',
  IE: 'Ireland',
};

/**
 * Map stored emulated location JSON back to a YAML location preset when it matches.
 *
 * @param emulatedLocation - JSON string from the server
 * @returns US-CA, IE, or undefined when the value is custom or missing
 */
export function decodeWebAuditorTestLocation(
  emulatedLocation: string | null | undefined,
): WebAuditorTestLocation | undefined {
  if (!emulatedLocation) {
    return undefined;
  }
  const normalized = emulatedLocation.trim();
  for (const [preset, json] of Object.entries(LOCATION_PRESET_JSON) as [
    WebAuditorTestLocation,
    string,
  ][]) {
    if (normalized === json) {
      return preset;
    }
  }
  try {
    const parsed = JSON.parse(normalized) as { country?: string; countryRegion?: string };
    if (parsed.country === 'US' && parsed.countryRegion === 'CA') {
      return 'US-CA';
    }
    if (parsed.country === 'IE' && !parsed.countryRegion) {
      return 'IE';
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Build GraphQL fields for consent site checks and geo emulation from YAML.
 *
 * @param test - The test definition from transcend.yml
 * @returns consentSiteChecks and emulatedLocation when set
 */
export function buildConsentSiteTestGraphQLFields(
  test: WebAuditorTestInput,
): Pick<AuditorGraphQLRunFields, 'consentSiteChecks' | 'emulatedLocation' | 'region'> {
  const location = test.location;
  const region =
    test.region ?? (location !== undefined ? LOCATION_TO_AUDITOR_REGION[location] : undefined);
  return {
    ...(test['consent-site-checks'] !== undefined
      ? { consentSiteChecks: test['consent-site-checks'] }
      : {}),
    ...(location !== undefined ? { emulatedLocation: LOCATION_PRESET_JSON[location] } : {}),
    ...(region !== undefined ? { region } : {}),
  };
}

export function buildAuditorRunFields(test: WebAuditorTestInput): AuditorGraphQLRunFields {
  const consentFields = buildConsentSiteTestGraphQLFields(test);
  return {
    urlToScan: test.url,
    colorScheme: test['color-scheme'] ?? DEFAULT_AUDITOR_COLOR_SCHEME,
    deviceType: test['device-type'] ?? DEFAULT_AUDITOR_DEVICE_TYPE,
    browserSteps: JSON.stringify(test['browser-steps'] ?? DEFAULT_AUDITOR_BROWSER_STEPS),
    useGPC: test['use-gpc'] ?? false,
    ...consentFields,
  };
}

type AuditorScheduleGraphQLFields = AuditorGraphQLRunFields & {
  /** Test title */
  title: string;
  /** Run frequency in milliseconds, as a string */
  scheduleFrequency: string;
  /** ISO 8601 date and time of the first scheduled run */
  scheduleStartAt?: string;
  /** Test assertions as a JSON string, when set */
  assertions?: string;
};

/**
 * Build the GraphQL fields for creating or updating a schedule from a test.
 *
 * @param test - The test definition from transcend.yml
 * @param schedule - The test's schedule block
 * @param options - Options
 * @returns The schedule GraphQL fields, without the title or schedule ID
 */
export function buildAuditorScheduleFields(
  test: WebAuditorTestInput,
  schedule: WebAuditorTestSchedule,
  options: {
    /**
     * When true, omit `scheduleStartAt` unless the YAML sets `start-at`, so push
     * does not reset `scheduledAt` on the server. Clears stored assertions when
     * the test omits an assertions block.
     */
    isUpdate?: boolean;
  } = {},
): AuditorScheduleGraphQLFields {
  const { isUpdate = false } = options;
  const assertions = convertAssertionsToGql(test.assertions);
  const scheduleStartAt = schedule['start-at'] ?? (isUpdate ? undefined : new Date().toISOString());

  const assertionField = ((): { assertions?: string } => {
    if (assertions !== undefined) {
      return { assertions: JSON.stringify(assertions) };
    }
    if (isUpdate) {
      return { assertions: JSON.stringify({}) };
    }
    return {};
  })();

  return {
    ...buildAuditorRunFields(test),
    title: test.title,
    scheduleFrequency: String(schedule['frequency-days'] * ONE_DAY_MS),
    ...(scheduleStartAt !== undefined ? { scheduleStartAt } : {}),
    ...assertionField,
  };
}
