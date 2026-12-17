import { buildCommand } from '@stricli/core';

import {
  createAuthParameter,
  createTranscendUrlParameter,
} from '../../../lib/cli/common-parameters.js';
import { projectDryRunParameter } from '../../../lib/scaffolding/command-parameters.js';

export const pullConsentSitesCommand = buildCommand({
  loader: async () => {
    const { pullConsentSites } = await import('./impl.js');
    return pullConsentSites;
  },
  parameters: {
    flags: {
      auth: createAuthParameter({
        scopes: 'Varies',
      }),
      transcendUrl: createTranscendUrlParameter(),
      file: {
        kind: 'parsed',
        parse: String,
        brief:
          'Path to the existing transcend.yml to pull consent sites into. The file is updated in place.',
        default: './transcend.yml',
      },
      overlayFile: {
        kind: 'parsed',
        parse: String,
        brief:
          'Optional second transcend.yml whose consent-site teams, owners, and attributes carry forward for hosts still in the file. Used to preserve labels added on an open pull request branch.',
        optional: true,
      },
      dryRun: {
        ...projectDryRunParameter,
        brief: 'Show how the file would change without writing it',
      },
    },
  },
  docs: {
    brief: 'Pull consent sites into an existing transcend.yml, keeping repo labels',
    fullDescription: `Pulls the \`consentSites\` resource from your Transcend instance and merges it into an existing transcend.yml in place.

Rows already in the file keep their values. The pull only fills fields a repo row does not set and appends hosts that are only in the pull. Empty \`owners\` and \`teams\` lists count as unset.

Every consent-site host is added to \`consent-manager.domains\` (ports stripped) so the merged file still passes the \`consentSitesInDomains\` check. \`<<parameters...>>\` tokens in the file are preserved verbatim instead of needing values. The result is schema-checked before anything is written.

Pass \`--overlayFile\` with a second transcend.yml to carry \`teams\`, \`owners\`, and \`attributes\` forward for hosts that are still present after the pull. Pulling needs the View Consent Manager scope.`,
  },
});
