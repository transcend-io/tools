import path from 'node:path';

import { ConsentTrackerStatus } from '@transcend-io/privacy-types';
import {
  buildTranscendGraphQLClient,
  mergePulledTranscendInput,
  parseTranscendYaml,
  pullTranscendConfiguration,
  rowKeyForSection,
  serializeTranscendYaml,
  TranscendPullResource,
  type TranscendInput,
} from '@transcend-io/sdk';
import { mapSeries } from '@transcend-io/utils';
import colors from 'colors';
import { createTwoFilesPatch } from 'diff';

import { ADMIN_DASH_INTEGRATIONS } from '../../../constants.js';
import type { LocalContext } from '../../../context.js';
import { validateTranscendAuth } from '../../../lib/api-keys/index.js';
import { doneInputValidation } from '../../../lib/cli/done-input-validation.js';
import { DEFAULT_CONSENT_TRACKER_STATUSES, DEFAULT_TRANSCEND_PULL_RESOURCES } from './command.js';

export interface PullCommandFlags {
  auth: string;
  resources?: (TranscendPullResource | 'all')[];
  file: string;
  transcendUrl: string;
  dataSiloIds?: string[];
  integrationNames?: string[];
  trackerStatuses?: ConsentTrackerStatus[];
  pageSize: number;
  skipDatapoints: boolean;
  skipSubDatapoints: boolean;
  includeGuessedCategories: boolean;
  debug: boolean;
  dryRun: boolean;
  /** Merge the pull into the existing file instead of replacing it */
  merge: boolean;
  /** With --merge, carry label fields from this second file onto rows with the same identity */
  overlayFile?: string;
}

/** Value substituted for a `<<parameters...>>` token while a file is parsed and merged */
function preservedParameterSentinel(name: string): string {
  return `__transcend-preserved-parameter-${name}__`;
}

/** Map every `<<parameters.name>>` token in a file to its sentinel, for `parseTranscendYaml` */
function preservedParameterVariables(contents: string): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const match of contents.matchAll(/<<parameters\.(.+?)>>/g)) {
    variables[match[1]] = preservedParameterSentinel(match[1]);
  }
  return variables;
}

/** Put `<<parameters...>>` tokens back where a sentinel was written */
function restorePreservedParameters(contents: string, variables: Record<string, string>): string {
  return Object.entries(variables).reduce(
    (restored, [name, sentinel]) => restored.split(sentinel).join(`<<parameters.${name}>>`),
    contents,
  );
}

/** Values for the schema check, so preserved tokens parse without real secrets */
function offlineParameterVariables(variables: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.keys(variables).map((name) => [name, 'offline-inventory-check']),
  );
}

function cloneValue<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Copy label fields (`teams`, `owners`, `attributes`) from overlay rows onto merged rows
 * with the same natural identity, in every section that has one (consent sites by host,
 * data flows by value and type, cookies by name, and so on; see `rowKeyForSection`).
 * Overlay rows with no match in the merged file are ignored, so deleted rows cannot come
 * back or conflict. Empty label lists in the overlay count as unset and never wipe labels
 * already in the repo file. Sections without a row identity are skipped.
 */
function applyOverlayLabels(merged: TranscendInput, overlay: TranscendInput): void {
  Object.entries(overlay).forEach(([section, overlaySection]) => {
    if (!Array.isArray(overlaySection)) {
      return;
    }
    const rowKeyFn = rowKeyForSection(section);
    const mergedSection: unknown = merged[section as keyof TranscendInput];
    if (!rowKeyFn || !Array.isArray(mergedSection)) {
      return;
    }
    const mergedRowByKey = new Map<string, Record<string, unknown>>();
    mergedSection.forEach((row) => {
      if (!isRecord(row)) {
        return;
      }
      const key = rowKeyFn(row);
      if (key !== undefined) {
        mergedRowByKey.set(key, row);
      }
    });
    overlaySection.forEach((overlayRow) => {
      if (!isRecord(overlayRow)) {
        return;
      }
      const overlayRecord: Record<string, unknown> = overlayRow;
      const key = rowKeyFn(overlayRecord);
      const mergedRow = key !== undefined ? mergedRowByKey.get(key) : undefined;
      if (!mergedRow) {
        return;
      }
      (['teams', 'owners', 'attributes'] as const).forEach((field) => {
        const value = overlayRecord[field];
        if (Array.isArray(value) && value.length > 0) {
          mergedRow[field] = cloneValue(value);
        }
      });
    });
  });
}

/**
 * Union every consent-site host into `consent-manager.domains`, ports stripped, so a
 * ported host such as `localhost:5173` does not duplicate the bare `localhost` entry.
 * Existing entries keep their order and any ports they already carry.
 */
function unionConsentSiteHostsIntoDomains(input: TranscendInput): void {
  const hosts = (input['consent-sites'] ?? []).map((row) =>
    row.host.trim().replace(/:[0-9]+$/, ''),
  );
  const existingDomains = input['consent-manager']?.domains ?? [];
  input['consent-manager'] = {
    ...input['consent-manager'],
    domains: [...new Set([...existingDomains, ...hosts])],
  };
}

export async function pull(
  this: LocalContext,
  {
    auth,
    resources = DEFAULT_TRANSCEND_PULL_RESOURCES,
    file,
    transcendUrl,
    dataSiloIds = [],
    integrationNames = [],
    trackerStatuses = DEFAULT_CONSENT_TRACKER_STATUSES,
    pageSize,
    skipDatapoints,
    skipSubDatapoints,
    includeGuessedCategories,
    debug,
    dryRun,
    merge = false,
    overlayFile,
  }: PullCommandFlags,
): Promise<void> {
  doneInputValidation(this.process);

  // The overlay only makes sense when merging into an existing file
  if (overlayFile && !merge) {
    this.logger.error(
      colors.red(
        'Pass --overlayFile together with --merge. Without --merge there is no existing file to carry labels into.',
      ),
    );
    this.process.exitCode = 1;
    return;
  }

  // Parse the overlay once, preserving its `<<parameters...>>` tokens like the target file
  let overlayInput: TranscendInput | undefined;
  let overlayVariables: Record<string, string> = {};
  if (overlayFile) {
    if (!this.fs.existsSync(overlayFile)) {
      this.logger.error(
        colors.red(`The overlay file path does not exist on disk: ${overlayFile}.`),
      );
      this.process.exitCode = 1;
      return;
    }
    const overlayContents = this.fs.readFileSync(overlayFile, 'utf8');
    overlayVariables = preservedParameterVariables(overlayContents);
    try {
      overlayInput = parseTranscendYaml(overlayContents, overlayVariables, overlayFile);
    } catch (err) {
      this.logger.error(
        colors.red(
          `Cannot use overlay file "${overlayFile}" because it is invalid: ${err.message}`,
        ),
      );
      this.process.exitCode = 1;
      return;
    }
  }

  const resourcesToPull: TranscendPullResource[] = resources.includes('all')
    ? Object.values(TranscendPullResource)
    : (resources as TranscendPullResource[]);

  // Serialize the pull, merging into the existing file when --merge is set and the file is there.
  // `<<parameters...>>` tokens survive the round trip, and the merged text is schema-checked
  // with the same parser push uses before anything is written.
  const renderConfiguration = (filePath: string, configuration: TranscendInput): string => {
    if (!merge || !this.fs.existsSync(filePath)) {
      return serializeTranscendYaml(configuration);
    }
    const existingContents = this.fs.readFileSync(filePath, 'utf8');
    const preservedVariables = {
      ...preservedParameterVariables(existingContents),
      ...overlayVariables,
    };
    let existing: TranscendInput;
    try {
      existing = parseTranscendYaml(existingContents, preservedVariables, filePath);
    } catch (err) {
      throw new Error(
        `Cannot merge the pull into "${filePath}" because the existing file is invalid: ${err.message} Fix the file, or pull without --merge to overwrite it.`,
      );
    }
    try {
      const merged = mergePulledTranscendInput(existing, configuration);
      if (resourcesToPull.includes(TranscendPullResource.ConsentSites)) {
        unionConsentSiteHostsIntoDomains(merged);
      }
      if (overlayInput) {
        applyOverlayLabels(merged, overlayInput);
      }
      const contents = restorePreservedParameters(
        serializeTranscendYaml(merged),
        preservedVariables,
      );
      parseTranscendYaml(contents, offlineParameterVariables(preservedVariables), filePath);
      return contents;
    } catch (err) {
      throw new Error(
        `Cannot merge the pull into "${filePath}" because the merged result is invalid: ${err.message}`,
      );
    }
  };

  // Write the file, or with --dryRun show how it would change
  const writeConfiguration = (filePath: string, contents: string): void => {
    if (!dryRun) {
      this.logger.info(colors.magenta(`Writing configuration to file "${filePath}"...`));
      this.fs.writeFileSync(filePath, contents);
      return;
    }
    const existing = this.fs.existsSync(filePath) ? this.fs.readFileSync(filePath, 'utf8') : '';
    if (existing === contents) {
      this.logger.info(colors.green(`No changes to "${filePath}".`));
      return;
    }
    this.logger.info(
      createTwoFilesPatch(filePath, filePath, existing, contents, '', '', { context: 3 }),
    );
  };

  // Parse authentication as API key or path to list of API keys
  const apiKeyOrList = await validateTranscendAuth(auth, this);

  // Sync to Disk
  if (typeof apiKeyOrList === 'string') {
    try {
      // Create a GraphQL client
      const client = buildTranscendGraphQLClient(transcendUrl, apiKeyOrList);

      const configuration = await pullTranscendConfiguration(client, {
        dataSiloIds,
        integrationNames,
        resources: resourcesToPull,
        pageSize,
        debug,
        skipDatapoints,
        skipSubDatapoints,
        includeGuessedCategories,
        trackerStatuses,
        logger: this.logger,
      });

      writeConfiguration(file, renderConfiguration(file, configuration));
    } catch (err) {
      this.logger.error(
        colors.red(`An error occurred syncing the schema: ${debug ? err.stack : err.message}`),
      );
      this.process.exit(1);
    }

    // Indicate success
    this.logger.info(
      colors.green(
        dryRun
          ? `Dry run complete. Nothing was written to ${file}.`
          : `Successfully synced yaml file to disk at ${file}! View at ${ADMIN_DASH_INTEGRATIONS}`,
      ),
    );
  } else {
    if (!this.fs.lstatSync(file).isDirectory()) {
      throw new Error(
        'File is expected to be a folder when passing in a list of API keys to pull from. e.g. --file=./working/',
      );
    }

    const encounteredErrors: string[] = [];
    await mapSeries(apiKeyOrList, async (apiKey, ind) => {
      const prefix = `[${ind + 1}/${apiKeyOrList.length}][${apiKey.organizationName}] `;
      this.logger.info(
        colors.magenta(`~~~\n\n${prefix}Attempting to pull configuration...\n\n~~~`),
      );

      // Create a GraphQL client
      const client = buildTranscendGraphQLClient(transcendUrl, apiKey.apiKey);

      try {
        const configuration = await pullTranscendConfiguration(client, {
          dataSiloIds,
          integrationNames,
          resources: resourcesToPull,
          pageSize,
          debug,
          skipDatapoints,
          skipSubDatapoints,
          includeGuessedCategories,
          trackerStatuses,
          logger: this.logger,
        });

        const filePath = path.join(file, `${apiKey.organizationName}.yml`);
        writeConfiguration(filePath, renderConfiguration(filePath, configuration));

        this.logger.info(colors.green(`${prefix}Successfully pulled configuration!`));
      } catch (err) {
        this.logger.error(colors.red(`${prefix}Failed to sync configuration. - ${err.message}`));
        encounteredErrors.push(apiKey.organizationName);
      }
    });

    if (encounteredErrors.length > 0) {
      this.logger.info(
        colors.red(
          `Sync encountered errors for "${encounteredErrors.join(
            ',',
          )}". View output above for more information, or check out ${ADMIN_DASH_INTEGRATIONS}`,
        ),
      );

      this.process.exit(1);
    }
  }
}
