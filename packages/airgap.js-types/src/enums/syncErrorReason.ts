/**
 * Why a consent write to the sync endpoint failed
 */
export const SyncErrorReason = {
  /** Transport-level failure */
  Network: 'network',
  /** Non-success HTTP response */
  Http: 'http',
  /** Response could not be parsed */
  Parse: 'parse',
} as const;
/** Override type */
export type SyncErrorReason = (typeof SyncErrorReason)[keyof typeof SyncErrorReason];
