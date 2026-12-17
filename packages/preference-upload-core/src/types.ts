import { PreferenceQueryResponseItem, PreferenceTopicType } from '@transcend-io/privacy-types';
import * as t from 'io-ts';

/**
 * New response codec for the query endpoint
 */
export const ConsentPreferenceResponse = t.intersection([
  t.type({
    nodes: t.array(PreferenceQueryResponseItem),
  }),
  t.partial({
    /** Cursor for next page (opaque) */
    cursor: t.string,
  }),
]);

/**
 * Type override
 */
export type ConsentPreferenceResponse = t.TypeOf<typeof ConsentPreferenceResponse>;

/** Identifier filter (new shape) */
export type PreferenceIdentifier = {
  /** e.g., "email", "phone" */
  name: string;
  /** identifier value */
  value: string;
};

/** Filter shape for the new query endpoint */
export type PreferencesQueryFilter = {
  /** Identifiers to filter by */
  identifiers?: PreferenceIdentifier[];
  /** Consent collection time */
  timestampBefore?: string;
  /** Consent collection time */
  timestampAfter?: string;
  /** System updatedAt time */
  system?: {
    /** Updated before this time */
    updatedBefore?: string;
    /** Updated after this time */
    updatedAfter?: string;
  };
};

/** Which dimension we chunk on */
export type ChunkMode = 'timestamp' | 'updated';

/** Progress info emitted during preference upload/fetch operations */
export interface PreferenceUploadProgress {
  /** How many records just succeeded */
  successDelta: number;
  /** Cumulative successes in this file */
  successTotal: number;
  /** Total records that will be uploaded in this file */
  fileTotal: number;
}

export interface PreferenceTopic {
  /** ID of preference topic */
  id: string;
  /** Slug of preference topic */
  slug: string;
  /** Title of topic */
  title: {
    /** ID */
    id: string;
    /** Default message */
    defaultMessage: string;
  };
  /** Whether to show in privacy center */
  showInPrivacyCenter: boolean;
  /** Description to display in privacy center */
  displayDescription: {
    /** ID */
    id: string;
    /** Default message */
    defaultMessage: string;
  };
  /** Type of preference topic */
  type: PreferenceTopicType;
  /** Default configuration */
  defaultConfiguration: string;
  /** Display color for the preference topic */
  color?: string;
  /** Option values */
  preferenceOptionValues: {
    /** Slug of value */
    slug: string;
    /** Title of value */
    title: {
      /** ID */
      id: string;
      /** Default message */
      defaultMessage: string;
    };
  }[];
  /** Related purpose */
  purpose: {
    /** Slug */
    trackingType: string;
  };
}
