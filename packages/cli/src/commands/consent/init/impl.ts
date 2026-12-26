import { ConsentTrackerStatus } from '@transcend-io/privacy-types';
import {
  buildTranscendGraphQLClient,
  pullTranscendConfiguration,
  serializeTranscendYaml,
  TranscendPullResource,
} from '@transcend-io/sdk';
import colors from 'colors';

import type { LocalContext } from '../../../context.js';
import { validateTranscendAuth } from '../../../lib/api-keys/index.js';
import { doneInputValidation } from '../../../lib/cli/done-input-validation.js';
import { DEFAULT_CONSENT_TRACKER_STATUSES } from '../../inventory/pull/command.js';

/** Consent-as-code resources written into transcend.yml */
export const CONSENT_AS_CODE_PULL_RESOURCES: TranscendPullResource[] = [
  TranscendPullResource.ConsentManager,
  TranscendPullResource.ConsentSites,
  TranscendPullResource.DataFlows,
  TranscendPullResource.Cookies,
  TranscendPullResource.Purposes,
];

export interface ConsentInitCommandFlags {
  auth: string;
  file: string;
  transcendUrl: string;
  trackerStatuses?: ConsentTrackerStatus[];
  pageSize: number;
  debug: boolean;
  force: boolean;
}

const DEFAULT_PAGE_SIZE = 50;

export async function init(
  this: LocalContext,
  {
    auth,
    file,
    transcendUrl,
    trackerStatuses = DEFAULT_CONSENT_TRACKER_STATUSES,
    pageSize = DEFAULT_PAGE_SIZE,
    debug,
    force,
  }: ConsentInitCommandFlags,
): Promise<void> {
  doneInputValidation(this.process);

  if (this.fs.existsSync(file) && !force) {
    this.logger.error(
      colors.red(
        `Refusing to overwrite existing file "${file}". Pass --force to replace it, or choose another path with --file.`,
      ),
    );
    this.process.exit(1);
    return;
  }

  const apiKeyOrList = await validateTranscendAuth(auth, this);
  if (typeof apiKeyOrList !== 'string') {
    this.logger.error(
      colors.red(
        'consent init expects a single API key, not a JSON file of keys. Use one organization API key.',
      ),
    );
    this.process.exit(1);
    return;
  }

  try {
    const client = buildTranscendGraphQLClient(transcendUrl, apiKeyOrList);
    this.logger.info(colors.magenta('Pulling consent configuration from Transcend...'));

    const configuration = await pullTranscendConfiguration(client, {
      resources: CONSENT_AS_CODE_PULL_RESOURCES,
      dataSiloIds: [],
      integrationNames: [],
      pageSize,
      debug,
      trackerStatuses,
      logger: this.logger,
    });

    const contents = serializeTranscendYaml(configuration);
    this.logger.info(colors.magenta(`Writing consent-as-code file to "${file}"...`));
    this.fs.writeFileSync(file, contents);

    this.logger.info(colors.green(`Wrote ${file}.`));
    this.logger.info(`\n${colors.bold('Next steps')}`);
    this.logger.info(
      `  transcend inventory push --auth="$TRANSCEND_API_KEY" --dryRun --file="${file}"`,
    );
    this.logger.info(`  transcend consent deploy --auth="$TRANSCEND_API_KEY"`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : undefined;
    this.logger.error(
      colors.red(`Failed to scaffold transcend.yml: ${debug && stack ? stack : message}`),
    );
    this.process.exit(1);
  }
}
