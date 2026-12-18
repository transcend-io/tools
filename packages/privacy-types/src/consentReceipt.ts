/** How the browser collected a consent receipt */
export const ConsentTrigger = {
  /** User confirmed through the consent UI */
  Ui: 'ui',
  /** Collected through a programmatic API call */
  Api: 'api',
  /** Collected in response to a browser privacy signal */
  PrivacySignal: 'privacy-signal',
  /** Collected during a preference sync */
  Sync: 'sync',
} as const;

/** Override type */
export type ConsentTrigger = (typeof ConsentTrigger)[keyof typeof ConsentTrigger];

/** Privacy signals observed when a consent receipt was collected */
export const ConsentCollectionPrivacySignal = {
  GlobalPrivacyControl: 'GPC',
  DoNotTrack: 'DNT',
} as const;

/** Override type */
export type ConsentCollectionPrivacySignal =
  (typeof ConsentCollectionPrivacySignal)[keyof typeof ConsentCollectionPrivacySignal];
