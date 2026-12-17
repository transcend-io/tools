import type { TrackingConsentDetails } from '@transcend-io/consent-server';

/**
 * Default mapping from Transcend purpose names to Segment category keys.
 * Override with {@link PurposeCategoryMapping} when your Segment categories differ.
 */
export const DEFAULT_PURPOSE_CATEGORY_MAPPING = {
  Essential: 'Essential',
  Functional: 'Functional',
  Analytics: 'Analytics',
  Advertising: 'Advertising',
  SaleOfInfo: 'DataSharing',
} as const;

export type PurposeCategoryMapping = Record<string, string>;

export type SegmentConsentContext = {
  consent: {
    categoryPreferences: Record<string, boolean>;
  };
};

const purposeAllowed = (
  purposes: TrackingConsentDetails['purposes'] | undefined,
  purpose: string,
): boolean => purposes?.[purpose] === true;

/**
 * Build Segment `context.consent` from a Transcend consent record.
 */
export const buildSegmentConsentContext = (
  consent: TrackingConsentDetails | undefined,
  mapping: PurposeCategoryMapping = DEFAULT_PURPOSE_CATEGORY_MAPPING,
): SegmentConsentContext => {
  const categoryPreferences: Record<string, boolean> = {};
  for (const [purpose, category] of Object.entries(mapping)) {
    categoryPreferences[category] = purposeAllowed(consent?.purposes, purpose);
  }
  return { consent: { categoryPreferences } };
};
