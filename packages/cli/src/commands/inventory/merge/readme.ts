import { buildExamples } from '../../../lib/docgen/buildExamples.js';
import type { InventoryMergeCommandFlags } from './impl.js';

const examples = buildExamples<InventoryMergeCommandFlags>(
  ['inventory', 'merge'],
  [
    {
      description: 'Merge a shared file and one site-group file into a deployable transcend.yml',
      flags: {
        files: ['./shared.yml', './labs.yml'],
        output: './transcend.yml',
      },
    },
    {
      description: 'Preview the merged file in CI without writing it',
      flags: {
        files: ['./shared.yml', './labs.yml', './labs-live.yml'],
        output: './transcend.yml',
        dryRun: true,
      },
    },
    {
      description:
        'Merge only the site groups that are ready for production (labs-live is still in test)',
      flags: {
        files: ['./shared.yml', './labs.yml', './marketing.yml'],
      },
    },
  ],
);

export default `#### Examples

${examples}

Rows merge by natural identity: data flows by type and value, cookies by name and isRegex,
consent sites by host, purposes and partitions by name. When two files set different values for
the same row — for example different \`trackingPurposes\` for the same data flow — the command
prints every conflict and exits with code 1 without writing the output file.

\`consent-manager.domains\` unions across files, so a shared file can carry production domains
while a site-group file adds its own. Any other \`consent-manager\` field set in two files must
match.

The command runs offline. It reads files with the same parser as \`inventory push\`, so a file
that merges cleanly here also passes \`inventory check\`.
`;
