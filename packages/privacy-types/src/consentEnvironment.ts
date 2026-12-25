export const ConsentEnvironment = {
  /** Customer test bundle */
  Test: 'TEST',
  /** Customer staging bundle */
  Staging: 'STAGING',
  /** Production bundle */
  Production: 'PRODUCTION',
} as const;

/** Override type */
export type ConsentEnvironment = (typeof ConsentEnvironment)[keyof typeof ConsentEnvironment];

/** CDN path segment that hosts each environment's bundle, as in `/<path>/<bundleId>/airgap.js` */
export const CONSENT_ENVIRONMENT_BUNDLE_PATH = {
  [ConsentEnvironment.Test]: 'cm-test',
  [ConsentEnvironment.Staging]: 'cm-staging',
  [ConsentEnvironment.Production]: 'cm',
} as const satisfies Record<ConsentEnvironment, string>;
