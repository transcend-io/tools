const isProbablyNotEncoded = (consentCookie: string): boolean => consentCookie[0] === '{';

const isProbablyURLEncoded = (consentCookie: string): boolean => consentCookie[0] === '%';

/**
 * Decode a raw, URL-encoded, or Base64-encoded consent cookie value.
 * Matches airgap.js first-character heuristics.
 */
export const decodeConsentCookie = (consentCookie: string): string => {
  if (!consentCookie) {
    return '';
  }
  try {
    if (isProbablyNotEncoded(consentCookie)) {
      return consentCookie;
    }
    if (isProbablyURLEncoded(consentCookie)) {
      return decodeURIComponent(consentCookie);
    }
    return Buffer.from(consentCookie, 'base64').toString('utf8');
  } catch {
    return '';
  }
};
