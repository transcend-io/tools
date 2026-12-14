/** Options passed from the parent upload-preferences process to worker children */
export interface TaskCommonOpts {
  auth: string;
  partition: string;
  sombraAuth?: string;
  transcendUrl: string;
  directory: string;
  skipConflictUpdates: boolean;
  uploadConcurrency: number;
  uploadLogInterval: number;
  maxChunkSize: number;
  downloadIdentifierConcurrency: number;
  rateLimitRetryDelay: number;
  maxRecordsToReceipt: number;
  skipWorkflowTriggers: boolean;
  skipExistingRecordCheck: boolean;
  isSilent: boolean;
  dryRun: boolean;
  attributes: string;
  forceTriggerWorkflows: boolean;
  /** Path to the column-mapping config file */
  schemaFile: string;
  /** Directory where per-file receipts are written */
  receiptsFolder: string;
}

/** Fields on the main command flags that map into worker task options */
export type UploadPreferencesWorkerFlags = Pick<
  TaskCommonOpts,
  | 'auth'
  | 'partition'
  | 'sombraAuth'
  | 'directory'
  | 'transcendUrl'
  | 'skipConflictUpdates'
  | 'uploadConcurrency'
  | 'uploadLogInterval'
  | 'maxChunkSize'
  | 'downloadIdentifierConcurrency'
  | 'rateLimitRetryDelay'
  | 'maxRecordsToReceipt'
  | 'skipWorkflowTriggers'
  | 'skipExistingRecordCheck'
  | 'isSilent'
  | 'dryRun'
  | 'attributes'
  | 'forceTriggerWorkflows'
> & {
  schemaFile: string;
  receiptsFolder: string;
};

/**
 * Copy upload-preferences flags into worker task options.
 *
 * @param flags - Worker-ready flags from the parent command
 * @returns Task options sent to child processes
 */
export function buildCommonOpts(flags: UploadPreferencesWorkerFlags): TaskCommonOpts {
  return { ...flags };
}
