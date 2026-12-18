/**
 * Discriminator for the airgap.js `error` event detail
 */
export const AirgapError = {
  /** A consent write to the sync endpoint failed */
  Sync: 'sync',
} as const;
/** Override type */
export type AirgapError = (typeof AirgapError)[keyof typeof AirgapError];
