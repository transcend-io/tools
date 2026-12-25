/** The broad category that a Web Auditor finding belongs to */
export const FindingClass = {
  /** Airgap is not on the page at all */
  AirgapNotFound: 'AirgapNotFound',
  /** A cookie was stored that Airgap should have regulated, but did not */
  UnexpectedCookieStored: 'UnexpectedCookieStored',
  /** A network request was made that Airgap should have regulated, but did not */
  UnexpectedDataFlow: 'UnexpectedDataFlow',
  /** A stored cookie has no relevant entry in the consent configuration */
  UnregulatedCookieStored: 'UnregulatedCookieStored',
  /** A network request has no relevant entry in the consent configuration */
  UnregulatedNetworkRequestMade: 'UnregulatedNetworkRequestMade',
  /** The consent configuration suggests a cookie could be classified differently */
  CookieMisclassified: 'CookieMisclassified',
  /** The consent configuration suggests a data flow could be classified differently */
  DataFlowMisclassified: 'DataFlowMisclassified',
  /** Facebook's Limited Data Use rule */
  FacebookLDU: 'FacebookLDU',
  /** Google's Restricted Data Processing rule */
  GoogleRDP: 'GoogleRDP',
  /** Microsoft Advertising rule */
  MicrosoftAdvertising: 'MicrosoftAdvertising',
  /** Pinterest Ads rule */
  PinterestAds: 'PinterestAds',
  /** TikTok Pixel rule */
  TikTokPixel: 'TikTokPixel',
  /** Twitter Ads rule */
  TwitterAds: 'TwitterAds',
  /** A finding that just has a description attached */
  Other: 'Other',
  /** Inventory tracker row is marked needs review */
  TrackerNeedsReview: 'TrackerNeedsReview',
  /** A non-essential request was sent before any interaction */
  PreConsentTracking: 'PreConsentTracking',
  /** A non-essential purpose is on before any interaction */
  PermissiveDefault: 'PermissiveDefault',
  /** No regime or a regime with no purposes */
  RegimeMismatch: 'RegimeMismatch',
  /** Third-party host loads before airgap.js or the tag is mis-ordered */
  AirgapLoadOrder: 'AirgapLoadOrder',
  /** Airgap reports trackers but does not block */
  ReportOnlyMode: 'ReportOnlyMode',
  /** Cross-origin iframe or HttpOnly cookie the scanner cannot regulate */
  UnregulatableTracker: 'UnregulatableTracker',
} as const;

/** Override type for FindingClass */
export type FindingClass = (typeof FindingClass)[keyof typeof FindingClass];

/** Severity level of a Web Auditor finding, from least to most severe */
export const FindingSeverity = {
  Informational: 'Informational',
  Low: 'Low',
  Medium: 'Medium',
  High: 'High',
  Critical: 'Critical',
} as const;

/** Override type for FindingSeverity */
export type FindingSeverity = (typeof FindingSeverity)[keyof typeof FindingSeverity];

/** Geographic region a Web Auditor run executes in */
export const AuditorRegion = {
  /** US California (us-west-1) */
  California: 'California',
  /** Ireland (eu-west-1) */
  Ireland: 'Ireland',
} as const;

/** Override type for AuditorRegion */
export type AuditorRegion = (typeof AuditorRegion)[keyof typeof AuditorRegion];

/** Status of a single Web Auditor run */
export const AuditorRunStatus = {
  /** This run is queued to be run */
  Queued: 'Queued',
  /** The auditor lambda was triggered and is in progress */
  Processing: 'Processing',
  /** This run was skipped or cancelled */
  Skipped: 'Skipped',
  /** Error state */
  Error: 'Error',
  /** The run is complete and processed */
  Complete: 'Complete',
} as const;

/** Override type for AuditorRunStatus */
export type AuditorRunStatus = (typeof AuditorRunStatus)[keyof typeof AuditorRunStatus];

/** Color scheme for the browser used by a Web Auditor run */
export const AuditorColorScheme = {
  /** Light mode */
  Light: 'light',
  /** Dark mode */
  Dark: 'dark',
} as const;

/** Override type for AuditorColorScheme */
export type AuditorColorScheme = (typeof AuditorColorScheme)[keyof typeof AuditorColorScheme];
