export { decodeConsentCookie } from './decodeConsentCookie.js';
export { consentCookieName, getCookieValue, parseConsentCookie } from './parseConsentCookie.js';
export { isConsented, resolvePurposeConsent } from './isConsented.js';
export type {
  ConsentDecision,
  ConsentDecisionCallback,
  ConsentDecisionReason,
  IsConsentedOptions,
  ParseConsentCookieOptions,
  ResolvePurposeConsentOptions,
  TrackingConsent,
  TrackingConsentDetails,
} from './types.js';
