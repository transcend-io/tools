import {
  buildTranscendGraphQLClient,
  checkTranscendInput,
  mergePulledTranscendInput,
  parseTranscendYaml,
  pullTranscendConfiguration,
  serializeTranscendYaml,
  TranscendPullResource,
  type TranscendInput,
} from '@transcend-io/sdk';
import colors from 'colors';
import { createTwoFilesPatch } from 'diff';

import type { LocalContext } from '../../../context.js';
import { validateTranscendAuth } from '../../../lib/api-keys/index.js';
import { doneInputValidation } from '../../../lib/cli/done-input-validation.js';

/** CLI flags for `transcend inventory pull-consent-sites`. */
export interface PullConsentSitesCommandFlags {
  /** Transcend API key, or a path to a list of API keys */
  auth: string;
  /** Path to the existing transcend.yml to update in place */
  file: string;
  /** URL of the Transcend backend */
  transcendUrl: string;
  /** Optional second file whose consent-site labels carry forward */
  overlayFile?: string;
  /** Show how the file would change without writing it */
  dryRun: boolean;
}

type ConsentSiteRow = Exclude<TranscendInput['consent-sites'], undefined>[number];

/** Value substituted for a `<<parameters...>>` token while the file is parsed and merged */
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
  return Object.fromEntries(Object.keys(variables).map((name) => [name, 'offline-check']));
}

function cloneValue<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

/**
 * Copy label fields from overlay rows onto merged rows with the same host (trimmed,
 * case-insensitive). Overlay hosts that no longer exist in the merged file are ignored,
 * so deleted hosts cannot come back or conflict.
 */
function overlayConsentSiteLabels(merged: TranscendInput, overlay: TranscendInput): void {
  const mergedRows = merged['consent-sites'];
  const overlayRows = overlay['consent-sites'];
  if (!mergedRows || !overlayRows) {
    return;
  }
  const mergedRowByHost = new Map<string, ConsentSiteRow>();
  mergedRows.forEach((row) => {
    mergedRowByHost.set(row.host.trim().toLowerCase(), row);
  });
  overlayRows.forEach((overlayRow) => {
    const mergedRow = mergedRowByHost.get(overlayRow.host.trim().toLowerCase());
    if (!mergedRow) {
      return;
    }
    // Only label fields carry forward. Everything else is pull-managed.
    if (overlayRow.teams !== undefined) {
      mergedRow.teams = cloneValue(overlayRow.teams);
    }
    if (overlayRow.owners !== undefined) {
      mergedRow.owners = cloneValue(overlayRow.owners);
    }
    if (overlayRow.attributes !== undefined) {
      mergedRow.attributes = cloneValue(overlayRow.attributes);
    }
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

/**
 * Pull consent sites from the org into an existing transcend.yml: merge the pull into the
 * repo file, carry label fields forward from an optional overlay file, union hosts into
 * `consent-manager.domains`, preserve `<<parameters...>>` tokens, schema-check the result,
 * and only then write the file.
 *
 * @param this - CLI context
 * @param flags - Command flags
 */
export async function pullConsentSites(
  this: LocalContext,
  { auth, file, transcendUrl, overlayFile, dryRun }: PullConsentSitesCommandFlags,
): Promise<void> {
  doneInputValidation(this.process);

  if (!this.fs.existsSync(file)) {
    this.logger.error(
      colors.red(
        `The file path does not exist on disk: ${file}. Create it first with \`transcend inventory pull\`, then pull consent sites into it.`,
      ),
    );
    this.process.exitCode = 1;
    return;
  }

  const originalContents = this.fs.readFileSync(file, 'utf8');
  const preservedVariables = preservedParameterVariables(originalContents);

  let existing: TranscendInput;
  try {
    existing = parseTranscendYaml(originalContents, preservedVariables, file);
  } catch (err) {
    this.logger.error(
      colors.red(
        `Cannot pull consent sites into "${file}" because the existing file is invalid: ${err.message}`,
      ),
    );
    this.process.exitCode = 1;
    return;
  }

  let overlay: TranscendInput | undefined;
  if (overlayFile) {
    if (!this.fs.existsSync(overlayFile)) {
      this.logger.error(
        colors.red(`The overlay file path does not exist on disk: ${overlayFile}.`),
      );
      this.process.exitCode = 1;
      return;
    }
    const overlayContents = this.fs.readFileSync(overlayFile, 'utf8');
    Object.assign(preservedVariables, preservedParameterVariables(overlayContents));
    try {
      overlay = parseTranscendYaml(overlayContents, preservedVariables, overlayFile);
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

  const apiKeyOrList = await validateTranscendAuth(auth, this);
  if (typeof apiKeyOrList !== 'string') {
    this.logger.error(
      colors.red(
        'pull-consent-sites expects a single API key. Passing a list of API keys is only supported by `inventory pull`.',
      ),
    );
    this.process.exitCode = 1;
    return;
  }

  let pulled: TranscendInput;
  try {
    const client = buildTranscendGraphQLClient(transcendUrl, apiKeyOrList);
    pulled = await pullTranscendConfiguration(client, {
      dataSiloIds: [],
      integrationNames: [],
      resources: [TranscendPullResource.ConsentSites],
      pageSize: 50,
      debug: false,
      logger: this.logger,
    });
  } catch (err) {
    this.logger.error(colors.red(`Failed to pull consent sites: ${err.message}`));
    this.process.exitCode = 1;
    return;
  }

  let contents: string;
  try {
    const merged = mergePulledTranscendInput(existing, pulled);
    if (overlay) {
      overlayConsentSiteLabels(merged, overlay);
    }
    unionConsentSiteHostsIntoDomains(merged);
    contents = restorePreservedParameters(serializeTranscendYaml(merged), preservedVariables);
  } catch (err) {
    this.logger.error(
      colors.red(
        `Failed to merge pulled consent sites into "${file}": ${err.message} Nothing was written.`,
      ),
    );
    this.process.exitCode = 1;
    return;
  }

  // Schema-only check on the exact text that would be written. New hosts may still lack
  // teams and owners; `inventory check --rules=*` on the pull request enforces those.
  try {
    const parsed = parseTranscendYaml(
      contents,
      offlineParameterVariables(preservedVariables),
      file,
    );
    const findings = checkTranscendInput(parsed, []);
    findings.forEach(({ rule, severity, path, message }) => {
      const text = `${severity} [${rule}] ${path ? `${path}: ` : ''}${message}`;
      if (severity === 'warning') {
        this.logger.warn(colors.yellow(text));
      } else {
        this.logger.error(colors.red(text));
      }
    });
    if (findings.some(({ severity }) => severity === 'error')) {
      this.logger.error(
        colors.red(
          `The pulled consent sites do not pass the schema check for "${file}". Nothing was written.`,
        ),
      );
      this.process.exitCode = 1;
      return;
    }
  } catch (err) {
    this.logger.error(
      colors.red(
        `The pulled consent sites produce an invalid file: ${err.message} Nothing was written.`,
      ),
    );
    this.process.exitCode = 1;
    return;
  }

  if (dryRun) {
    if (contents === originalContents) {
      this.logger.info(colors.green(`No changes to "${file}".`));
      return;
    }
    this.logger.info(
      createTwoFilesPatch(file, file, originalContents, contents, '', '', { context: 3 }),
    );
    this.logger.info(colors.green(`Dry run complete. Nothing was written to ${file}.`));
    return;
  }

  this.logger.info(colors.magenta(`Writing configuration to file "${file}"...`));
  this.fs.writeFileSync(file, contents);
  this.logger.info(
    colors.green(
      `Successfully pulled consent sites into "${file}". View at Consent Management -> Domains`,
    ),
  );
}
