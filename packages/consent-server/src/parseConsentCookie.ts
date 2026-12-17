import { decodeConsentCookie } from './decodeConsentCookie.js';
import type { ParseConsentCookieOptions, TrackingConsentDetails } from './types.js';

const DEFAULT_COOKIE_NAME = 'tcm';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isTrackingConsentDetails = (value: unknown): value is TrackingConsentDetails => {
  if (!isRecord(value)) {
    return false;
  }
  return isRecord(value.purposes);
};

/**
 * Extract a named cookie value from a Cookie header string.
 */
export const getCookieValue = (
  cookieHeader: string | undefined,
  name: string,
): string | undefined => {
  if (!cookieHeader) {
    return undefined;
  }
  const parts = cookieHeader.split(/;\s*/);
  for (const part of parts) {
    const equalsPos = part.indexOf('=');
    if (equalsPos <= 0) {
      continue;
    }
    const cookieName = part.slice(0, equalsPos);
    if (cookieName === name) {
      return part.slice(equalsPos + 1);
    }
  }
  return undefined;
};

/**
 * Resolve the cookie name for a partition.
 */
export const consentCookieName = (partition?: string): string =>
  partition ? `${DEFAULT_COOKIE_NAME}-${partition}` : DEFAULT_COOKIE_NAME;

/**
 * Parse a Transcend consent cookie value or Cookie header.
 * Returns undefined when the value is missing or cannot be decoded.
 */
export const parseConsentCookie = (
  valueOrHeader: string | undefined,
  options: ParseConsentCookieOptions = {},
): TrackingConsentDetails | undefined => {
  if (!valueOrHeader) {
    return undefined;
  }

  const looksLikeHeader =
    valueOrHeader.includes(';') ||
    valueOrHeader.startsWith(`${DEFAULT_COOKIE_NAME}=`) ||
    (options.partition !== undefined && valueOrHeader.startsWith(`${DEFAULT_COOKIE_NAME}-`));

  const rawValue = looksLikeHeader
    ? getCookieValue(valueOrHeader, consentCookieName(options.partition))
    : valueOrHeader;

  if (!rawValue) {
    return undefined;
  }

  const decoded = decodeConsentCookie(rawValue);
  if (!decoded) {
    return undefined;
  }

  try {
    const parsed: unknown = JSON.parse(decoded);
    if (!isTrackingConsentDetails(parsed)) {
      return undefined;
    }
    return parsed;
  } catch {
    return undefined;
  }
};
