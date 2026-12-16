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
  schemaFile: string;
  receiptsFolder: string;
}

/**
 * Copy upload-preferences flags into worker task options.
 *
 * @param flags - Worker-ready flags from the parent command
 * @returns Task options sent to child processes
 */
export function buildCommonOpts(flags: TaskCommonOpts): TaskCommonOpts {
  return { ...flags };
}
