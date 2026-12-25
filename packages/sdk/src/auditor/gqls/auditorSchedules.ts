import type { AuditorColorScheme, AuditorRegion } from '@transcend-io/privacy-types';
import { gql } from 'graphql-request';

/** A Web Auditor schedule as returned by the GraphQL API */
export interface TranscendAuditorScheduleGql {
  /** Schedule ID */
  id: string;
  /** Schedule title. Null for schedules created outside of transcend.yml. */
  title?: string | null;
  /** URL scanned by each run of this schedule */
  urlToScan: string;
  /** Browser color scheme used by each run */
  colorScheme: AuditorColorScheme;
  /** Device viewport used by each run */
  deviceType: string;
  /** Browser steps for each run, as a JSON string */
  browserSteps: string;
  /** ISO 8601 date and time of the first scheduled run */
  scheduleStartAt: string;
  /** Run frequency in milliseconds, as a string */
  scheduleFrequency: string;
  /** Whether each run sends the Global Privacy Control signal */
  useGPC: boolean;
  /** Region each run executes in */
  region?: AuditorRegion | null;
  /** Test assertions for each run, as a JSON string. Null when not set. */
  assertions?: string | null;
  /** Consent site linked for inventory site checks, when set */
  consentSiteId?: string | null;
  /** Location preset JSON for geo emulation, when set */
  emulatedLocation?: string | null;
}

/** Full response from the AUDITOR_SCHEDULES query */
export interface TranscendCliAuditorSchedulesResponse {
  /** Schedules result */
  auditorSchedules: {
    /** List of schedule nodes */
    nodes: TranscendAuditorScheduleGql[];
    /** Total number of schedules */
    totalCount: number;
  };
}

export const AUDITOR_SCHEDULES = gql`
  query TranscendCliAuditorSchedules($first: Int!, $offset: Int!) {
    auditorSchedules(first: $first, offset: $offset) {
      totalCount
      nodes {
        id
        title
        urlToScan
        colorScheme
        deviceType
        browserSteps
        scheduleStartAt
        scheduleFrequency
        useGPC
        region
        assertions
        consentSiteId
        emulatedLocation
      }
    }
  }
`;

/** Full response from the CREATE_AUDITOR_SCHEDULE mutation */
export interface TranscendCliCreateAuditorScheduleResponse {
  /** Mutation result */
  createAuditorSchedule: {
    /** The created schedule */
    results: Pick<TranscendAuditorScheduleGql, 'id' | 'title'>;
  };
}

export const CREATE_AUDITOR_SCHEDULE = gql`
  mutation TranscendCliCreateAuditorSchedule($input: AuditorScheduleInput!) {
    createAuditorSchedule(input: $input) {
      results {
        id
        title
      }
    }
  }
`;

/** Full response from the UPDATE_AUDITOR_SCHEDULE mutation */
export interface TranscendCliUpdateAuditorScheduleResponse {
  /** Mutation result */
  updateAuditorSchedule: {
    /** The updated schedule */
    schedule: Pick<TranscendAuditorScheduleGql, 'id' | 'title'>;
  };
}

export const UPDATE_AUDITOR_SCHEDULE = gql`
  mutation TranscendCliUpdateAuditorSchedule($input: UpdateAuditorScheduleInput!) {
    updateAuditorSchedule(input: $input) {
      schedule {
        id
        title
      }
    }
  }
`;
