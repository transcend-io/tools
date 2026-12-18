import type { AuditorRunStatus, FindingClass, FindingSeverity } from '@transcend-io/privacy-types';
import { gql } from 'graphql-request';

/** Full response from the RUN_AUDITOR mutation */
export interface TranscendCliRunAuditorResponse {
  /** Mutation result */
  runAuditor: {
    /** The started run */
    results: {
      /** ID of the started run */
      runId: string;
    };
  };
}

export const RUN_AUDITOR = gql`
  mutation TranscendCliRunAuditor($input: AuditorRunInput!) {
    runAuditor(input: $input) {
      results {
        runId
      }
    }
  }
`;

/** A single Web Auditor run */
export interface TranscendAuditorRunGql {
  /** Run ID */
  id: string;
  /** Run status */
  status: AuditorRunStatus;
  /** Why the run failed, when it did */
  errorMessage?: string | null;
}

/** Full response from the AUDITOR_RUN query */
export interface TranscendCliAuditorRunResponse {
  /** Run result */
  auditorRun: {
    /** The run */
    run: TranscendAuditorRunGql;
  };
}

export const AUDITOR_RUN = gql`
  query TranscendCliAuditorRun($id: ID!) {
    auditorRun(id: $id) {
      run {
        id
        status
        errorMessage
      }
    }
  }
`;

/** A single Web Auditor finding */
export interface TranscendAuditorFindingGql {
  /** Finding ID */
  id: string;
  /** The broad category of the finding */
  class: FindingClass;
  /** Severity of the finding */
  severity: FindingSeverity;
  /** Whether the finding passed */
  passed: boolean;
  /** Human-readable description of the finding */
  message?: string | null;
}

/** Full response from the AUDITOR_FINDINGS query */
export interface TranscendCliAuditorFindingsResponse {
  /** Findings result */
  auditorFindings: {
    /** List of finding nodes */
    nodes: TranscendAuditorFindingGql[];
    /** Total number of findings */
    totalCount: number;
  };
}

export const AUDITOR_FINDINGS = gql`
  query TranscendCliAuditorFindings(
    $first: Int!
    $offset: Int!
    $filterBy: AuditorFindingFiltersInput!
  ) {
    auditorFindings(first: $first, offset: $offset, filterBy: $filterBy) {
      totalCount
      nodes {
        id
        class
        severity
        passed
        message
      }
    }
  }
`;
