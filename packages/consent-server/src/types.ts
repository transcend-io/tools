/**
 * Purpose consent map stored in the Transcend consent cookie.
 */
export type TrackingConsent = Record<string, boolean | 'Auto'>;

/**
 * Parsed consent cookie payload (subset used for server-side gating).
 */
export type TrackingConsentDetails = {
  purposes: TrackingConsent;
  confirmed?: boolean;
  prompted?: boolean;
  timestamp?: string;
  metadata?: Record<string, unknown>;
};

/**
 * Options for reading a consent cookie from a Cookie header or raw value.
 */
export type ParseConsentCookieOptions = {
  /**
   * Storage partition. When set, looks for `tcm-{partition}` instead of `tcm`.
   */
  partition?: string;
};

/**
 * Why a purpose resolved the way it did.
 */
export type ConsentDecisionReason =
  | 'purpose-allowed'
  | 'purpose-denied'
  | 'default-allowed'
  | 'default-denied'
  | 'expired-default-allowed'
  | 'expired-default-denied';

/**
 * Outcome for one purpose, passed to {@link ConsentDecisionCallback}s.
 */
export type ConsentDecision = {
  purpose: string;
  consented: boolean;
  reason: ConsentDecisionReason;
};

/**
 * Called once per purpose checked. Use it for local logging and metrics.
 * The callback makes no network calls itself.
 */
export type ConsentDecisionCallback = (decision: ConsentDecision) => void;

/**
 * Options for {@link isConsented}.
 */
export type IsConsentedOptions = {
  /**
   * Purpose defaults when the cookie is missing, unparseable, or unconfirmed.
   * Required so callers never accidentally treat absence as consent.
   */
  defaults: TrackingConsent;
  /**
   * Maximum cookie age in milliseconds. A cookie whose `timestamp` is older,
   * missing, or unparseable counts as unconfirmed.
   */
  maxAgeMs?: number;
  /**
   * Current time in milliseconds since the epoch. Defaults to `Date.now()`.
   * Inject it in tests.
   */
  now?: number;
  /**
   * Called once per purpose checked, in input order.
   */
  onDecision?: ConsentDecisionCallback;
};

/**
 * Options for resolving one purpose. Same fallbacks as {@link IsConsentedOptions},
 * except `defaults` is optional and missing defaults resolve to not consented.
 */
export type ResolvePurposeConsentOptions = {
  defaults?: TrackingConsent;
  maxAgeMs?: number;
  now?: number;
};
