import type { IsConsentedOptions, TrackingConsent, TrackingConsentDetails } from './types.js';

const resolvePurpose = (
  purposes: TrackingConsent,
  purpose: string,
  defaults: TrackingConsent,
): boolean => {
  const value = purposes[purpose];
  if (value === true) {
    return true;
  }
  if (value === false) {
    return false;
  }
  // 'Auto' and missing purposes fall back to caller defaults
  return defaults[purpose] === true;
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
  const { defaults } = options;
  if (purposes.length === 0) {
    return true;
  }

  if (!consent || consent.confirmed !== true) {
    return purposes.every((purpose) => defaults[purpose] === true);
  }

  return purposes.every((purpose) => resolvePurpose(consent.purposes, purpose, defaults));
};
