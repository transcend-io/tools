import { type PreferenceIdentifier } from '@transcend-io/preference-upload-core';
import type { PreferenceQueryResponseItem } from '@transcend-io/privacy-types';
import {
  buildTranscendGraphQLClient,
  createSombraGotInstance,
  fetchAllIdentifiers,
  fetchAllPurposesAndPreferences,
  fetchConsentPreferences,
  fetchConsentPreferencesChunked,
  transformPreferenceRecordToCsv,
} from '@transcend-io/sdk';
import colors from 'colors';

import type { LocalContext } from '../../../context.js';
import { doneInputValidation } from '../../../lib/cli/done-input-validation.js';
import { initCsvFile, appendCsvRowsOrdered } from '../../../lib/helpers/index.js';

// Known “core” columns your transformer usually produces up front.
// Leave this list conservative; we’ll still union with transformer keys.
const CORE_COLS = [
  'userId',
  'timestamp',
  'partition',
  'decryptionStatus',
  'updatedAt',
  'usp',
  'gpp',
  'tcf',
  'airgapVersion',
  'metadata',
  'metadataTimestamp',
];

export interface PullConsentPreferencesCommandFlags {
  auth: string;
  partition: string;
  sombraAuth?: string;
  file: string;
  transcendUrl: string;
  timestampBefore?: Date;
  exportIdentifiersWithDelimiter: string;
  timestampAfter?: Date;
  updatedBefore?: Date;
  updatedAfter?: Date;
  identifiers?: string[];
  concurrency: number;
  shouldChunk: boolean;
  windowConcurrency: number;
  maxChunks: number;
  maxLookbackDays: number;
}

export async function pullConsentPreferences(
  this: LocalContext,
  {
    auth,
    partition,
    sombraAuth,
    file,
    transcendUrl,
    timestampBefore,
    timestampAfter,
    updatedBefore,
    updatedAfter,
    identifiers = [],
    concurrency,
    shouldChunk,
    windowConcurrency,
    maxChunks,
    exportIdentifiersWithDelimiter,
    maxLookbackDays,
  }: PullConsentPreferencesCommandFlags,
): Promise<void> {
  doneInputValidation(this.process);

  // Create sombra instance to communicate with
  const sombra = await createSombraGotInstance(transcendUrl, auth, {
    logger: this.logger,
    sombraApiKey: sombraAuth,
    sombraUrl: this.process.env.SOMBRA_URL,
  });
  const client = buildTranscendGraphQLClient(transcendUrl, auth);

  // Identifiers are key:value, parse to PreferenceIdentifier[]
  const parsedIdentifiers = identifiers.map((identifier): PreferenceIdentifier => {
    if (!identifier.includes(':')) {
      return {
        name: 'email',
        value: identifier,
      };
    }
    const [name, value] = identifier.split(':');
    return { name, value };
  });

  // Build filter
  const filterBy = {
    ...(timestampBefore ? { timestampBefore: timestampBefore.toISOString() } : {}),
    ...(timestampAfter ? { timestampAfter: timestampAfter.toISOString() } : {}),
    ...(updatedAfter || updatedBefore
      ? {
          system: {
            ...(updatedBefore ? { updatedBefore: updatedBefore.toISOString() } : {}),
            ...(updatedAfter ? { updatedAfter: updatedAfter.toISOString() } : {}),
          },
        }
      : {}),
    ...(parsedIdentifiers.length > 0 ? { identifiers: parsedIdentifiers } : {}),
  };

  this.logger.info(
    `Fetching consent preferences from partition ${partition}, using mode=${
      shouldChunk ? 'chunked-stream' : 'paged-stream'
    }...`,
  );

  this.logger.info(colors.magenta(`Preparing CSV at: ${file}`));

  // Fetch full sets (purposes+topics, identifiers) to ensure header completeness
  const [purposesWithTopics, allIdentifiers] = await Promise.all([
    fetchAllPurposesAndPreferences(client, { logger: this.logger }),
    fetchAllIdentifiers(client, { logger: this.logger }),
  ]);

  // Identifier columns: exactly the identifier names
  const identifierCols = allIdentifiers.map((i) => i.name);

  // Preference topic columns: topic names (de-duped)
  const topicCols = Array.from(
    new Set(
      purposesWithTopics.flatMap((p) => p.topics?.map((t) => `${p.trackingType}_${t.slug}`) ?? []),
    ),
  ).sort((a, b) => a.localeCompare(b));

  // Some setups also want a per-purpose boolean column (e.g., “Email”, “Sms”).
  // If your transformer includes those, list them here, derived from purposes:
  const purposeCols = Array.from(new Set(purposesWithTopics.map((p) => p.trackingType))).sort(
    (a, b) => a.localeCompare(b),
  );

  // Build the complete header skeleton.
  // We’ll still union with the first transformed row’s keys to be safe.
  const completeHeadersList = [...CORE_COLS, ...identifierCols, ...purposeCols, ...topicCols];

  // Lazily initialize CSV header order from the first transformed row.
  let headerOrder: string[] | null = null;
  let wroteHeader = false;
  const writeRows = (items: PreferenceQueryResponseItem[]): void => {
    if (!items || items.length === 0) return;
    const rows = items.map((row) =>
      transformPreferenceRecordToCsv(row, exportIdentifiersWithDelimiter),
    );
    if (!wroteHeader) {
      const firstKeys = Object.keys(rows[0] ?? {});
      const seen = new Set<string>();
      headerOrder = [...completeHeadersList, ...firstKeys].filter((k) => {
        if (k === undefined) return false;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      initCsvFile(file, headerOrder);
      wroteHeader = true;
    }
    appendCsvRowsOrdered(file, rows, headerOrder!);
  };

  if (shouldChunk) {
    // Stream via chunked fetcher with page callback
    await fetchConsentPreferencesChunked(sombra, {
      partition,
      filterBy,
      limit: concurrency,
      windowConcurrency,
      maxChunks,
      maxLookbackDays,
      logger: this.logger,
      onItems: (items) => writeRows(items),
    });

    this.logger.info(colors.green(`Finished writing CSV to ${file}`));
    return;
  }

  // Non-chunked path: still stream page-by-page via onItems (no in-memory accumulation)
  await fetchConsentPreferences(sombra, {
    partition,
    filterBy,
    limit: concurrency, // page size (API max 50 enforced internally)
    logger: this.logger,
    onItems: (items) => writeRows(items),
  });

  this.logger.info(colors.green(`Finished writing CSV to ${file}`));
}
