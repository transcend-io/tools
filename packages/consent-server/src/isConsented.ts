import type {
  ConsentDecision,
  IsConsentedOptions,
  ResolvePurposeConsentOptions,
  TrackingConsentDetails,
} from './types.js';

const isConsentExpired = (
  consent: TrackingConsentDetails,
  maxAgeMs: number | undefined,
  now: number,
): boolean => {
  if (maxAgeMs === undefined) {
    return false;
  }
  const timestampMs = consent.timestamp ? Date.parse(consent.timestamp) : Number.NaN;
  if (Number.isNaN(timestampMs)) {
    return true;
  }
  return now - timestampMs > maxAgeMs;
};

const resolvedFromDefaults = (
  purpose: string,
  defaults: ResolvePurposeConsentOptions['defaults'],
  expired: boolean,
): ConsentDecision => {
  const consented = defaults?.[purpose] === true;
  if (expired) {
    return {
      purpose,
      consented,
      reason: consented ? 'expired-default-allowed' : 'expired-default-denied',
    };
  }
  return {
    purpose,
    consented,
    reason: consented ? 'default-allowed' : 'default-denied',
  };
};

/**
 * Resolve one purpose against a parsed consent cookie.
 * Missing, unparseable, unconfirmed, or expired consent falls back to `defaults`.
 */
export const resolvePurposeConsent = (
  consent: TrackingConsentDetails | undefined,
  purpose: string,
  options: ResolvePurposeConsentOptions = {},
): ConsentDecision => {
  if (!consent) {
    return resolvedFromDefaults(purpose, options.defaults, false);
  }

  const now = options.now ?? Date.now();
  if (isConsentExpired(consent, options.maxAgeMs, now)) {
    return resolvedFromDefaults(purpose, options.defaults, true);
  }

  if (consent.confirmed !== true) {
    return resolvedFromDefaults(purpose, options.defaults, false);
  }

  const value = consent.purposes[purpose];
  if (value === true) {
    return { purpose, consented: true, reason: 'purpose-allowed' };
  }
  if (value === false) {
    return { purpose, consented: false, reason: 'purpose-denied' };
  }
  // 'Auto' and missing purposes fall back to caller defaults
  return resolvedFromDefaults(purpose, options.defaults, false);
};

/**
 * Return true when every listed purpose is allowed.
 * Missing, unparseable, or unconfirmed consent fails closed to `defaults`.
 */
export const isConsented = (
  consent: TrackingConsentDetails | undefined,
  purposes: string[],
  options: IsConsentedOptions,
): boolean => {
  if (purposes.length === 0) {
    return true;
  }

  let allConsented = true;
  for (const purpose of purposes) {
    const decision = resolvePurposeConsent(consent, purpose, options);
    options.onDecision?.(decision);
    allConsented = allConsented && decision.consented;
  }
  return allConsented;
};
