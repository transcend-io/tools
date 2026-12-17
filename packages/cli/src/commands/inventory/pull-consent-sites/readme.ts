import { buildExamples } from '../../../lib/docgen/buildExamples.js';
import type { PullConsentSitesCommandFlags } from './impl.js';

const examples = buildExamples<PullConsentSitesCommandFlags>(
  ['inventory', 'pull-consent-sites'],
  [
    {
      description:
        'Pull new consent sites into the transcend.yml in this repo, keeping labels in git',
      flags: {
        file: './transcend.yml',
      },
    },
    {
      description:
        'Carry teams, owners, and attributes forward from an open pull request branch before the next pull',
      flags: {
        file: './transcend.yml',
        overlayFile: './bot-branch-transcend.yml',
      },
    },
    {
      description: 'Preview the pull in CI without writing the file',
      flags: {
        file: './transcend.yml',
        dryRun: true,
      },
    },
  ],
);

export default `#### Examples

${examples}

The file must already exist. Rows in the file win over pulled values, and empty \`owners\`/\`teams\`
lists count as unset, so the pull fills them. Sections other than \`consent-sites\` pass through
unchanged. Every host is unioned into \`consent-manager.domains\` with its port stripped.

\`<<parameters...>>\` tokens are preserved verbatim. No \`--variables\` are needed to keep them.

With \`--overlayFile\`, \`teams\`, \`owners\`, and \`attributes\` copy from the overlay file onto rows
with the same host. Overlay hosts that are no longer in the file are ignored, so deleted hosts
stay deleted and unrelated overlay edits cannot conflict.

The merged file is schema-checked before it is written. This command does not run the opt-in
\`inventory check --rules='*'\` rules: new hosts may lack a team or owner until someone labels
them. Run \`inventory check --rules='*'\` on the pull request so it cannot merge unlabeled.
`;
