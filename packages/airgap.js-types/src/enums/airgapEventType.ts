/**
 * Airgap event types that send the ConsentChangeEventDetails object with them
 */
export const AirgapConsentEventType = {
  /** Consent changed */
  ConsentChange: 'consent-change',
  /** Consent sync completed */
  Sync: 'sync',
  /** Consent resolution completed */
  ConsentResolution: 'consent-resolution',
} as const;
/** Override type */
export type AirgapConsentEventType =
  (typeof AirgapConsentEventType)[keyof typeof AirgapConsentEventType];

/**
 * airgap.js event type
 */
export const AirgapEventType = {
  ...AirgapConsentEventType,
  /** Recoverable airgap.js failure; filter with detail.type (AirgapError) */
  Error: 'error',
  /** Tracking purpose map finished loading */
  PurposeMapLoad: 'purpose-map-load',
  /** Privacy policy configuration was updated */
  PolicyUpdate: 'policy-update',
} as const;
/** Override type */
export type AirgapEventType = (typeof AirgapEventType)[keyof typeof AirgapEventType];
