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
 * Options for {@link isConsented}.
 */
export type IsConsentedOptions = {
  /**
   * Purpose defaults when the cookie is missing, unparseable, or unconfirmed.
   * Required so callers never accidentally treat absence as consent.
   */
  defaults: TrackingConsent;
};
