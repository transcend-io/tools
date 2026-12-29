import { buildCommand, numberParser } from '@stricli/core';
import { ConsentTrackerStatus } from '@transcend-io/privacy-types';

import {
  createAuthParameter,
  createTranscendUrlParameter,
} from '../../../lib/cli/common-parameters.js';

export const initCommand = buildCommand({
  loader: async () => {
    const { init } = await import('./impl.js');
    return init;
  },
  parameters: {
    flags: {
      auth: createAuthParameter({
        scopes: 'Varies',
      }),
      file: {
        kind: 'parsed',
        parse: String,
        brief: 'Path for the generated transcend.yml',
        default: './transcend.yml',
      },
      transcendUrl: createTranscendUrlParameter(),
      trackerStatuses: {
        kind: 'enum',
        values: Object.values(ConsentTrackerStatus),
        variadic: ',',
        brief: 'Cookie tracker statuses to include when pulling cookies. Defaults to all statuses.',
        optional: true,
      },
      pageSize: {
        kind: 'parsed',
        parse: numberParser,
        brief: 'Page size when paginating the Transcend API',
        default: '50',
      },
      debug: {
        kind: 'boolean',
        brief: 'Include debug logs while pulling configuration',
        default: false,
      },
      force: {
        kind: 'boolean',
        brief: 'Overwrite an existing file at --file',
        default: false,
      },
    },
  },
  docs: {
    brief: 'Scaffold a consent-as-code transcend.yml',
    fullDescription: `Pulls consent-manager, consent-sites, data-flows, cookies, and purposes from your Transcend organization and writes them to a transcend.yml file.

Use this to start managing Consent Manager configuration in git without hand-writing YAML sections.

The API key needs read scopes for each pulled resource (see the inventory pull documentation).`,
  },
});
