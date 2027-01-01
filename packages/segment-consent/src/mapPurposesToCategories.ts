import {
  resolvePurposeConsent,
  type ConsentDecisionCallback,
  type TrackingConsent,
  type TrackingConsentDetails,
} from '@transcend-io/consent-server';

/**
 * Rename or filter Transcend purposes into Segment category keys.
 * Keys are cookie purposes. Values are Segment Category IDs.
 */
export type PurposeCategoryMapping = Record<string, string>;

export type SegmentConsentContext = {
  consent: {
    categoryPreferences: Record<string, boolean>;
  };
};

export type BuildSegmentConsentContextOptions = {
  /**
   * Purpose-to-category rename or filter. When omitted, every purpose in the
   * cookie passes through unchanged, using the tracking type as the Segment
   * Category ID.
   */
  mapping?: PurposeCategoryMapping;
  /**
   * Purpose defaults for `Auto`, missing, unconfirmed, or expired consent.
   * When omitted, those cases resolve to false.
   */
  defaults?: TrackingConsent;
  /**
   * Maximum cookie age in milliseconds. Older, missing, or unparseable
   * timestamps count as unconfirmed.
   */
  maxAgeMs?: number;
  /**
   * Current time in milliseconds since the epoch. Defaults to `Date.now()`.
   * Inject it in tests.
   */
  now?: number;
  /**
   * Called once per emitted category, in mapping order.
   */
  onDecision?: ConsentDecisionCallback;
};

const identityMappingFor = (
  consent: TrackingConsentDetails | undefined,
  defaults: TrackingConsent | undefined,
): PurposeCategoryMapping => {
  const mapping: PurposeCategoryMapping = {};
  for (const purpose of Object.keys(consent?.purposes ?? {})) {
    mapping[purpose] = purpose;
  }
  for (const purpose of Object.keys(defaults ?? {})) {
    if (!(purpose in mapping)) {
      mapping[purpose] = purpose;
    }
  }
  return mapping;
};

/**
 * Build Segment `context.consent` from a Transcend consent record.
 * Create a Segment category whose Segment Category ID equals each tracking
 * type you want enforced, or pass `mapping` when your IDs differ.
 */
export const buildSegmentConsentContext = (
  consent: TrackingConsentDetails | undefined,
  options: BuildSegmentConsentContextOptions = {},
): SegmentConsentContext => {
  const purposeToCategory = options.mapping ?? identityMappingFor(consent, options.defaults);
  const categoryPreferences: Record<string, boolean> = {};
  for (const [purpose, category] of Object.entries(purposeToCategory)) {
    const decision = resolvePurposeConsent(consent, purpose, options);
    categoryPreferences[category] = decision.consented;
    options.onDecision?.(decision);
  }
  return { consent: { categoryPreferences } };
};
