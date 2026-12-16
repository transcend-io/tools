import { buildCommand } from '@stricli/core';

import { projectDryRunParameter } from '../../../lib/scaffolding/command-parameters.js';

export const mergeCommand = buildCommand({
  loader: async () => {
    const { merge } = await import('./impl.js');
    return merge;
  },
  parameters: {
    flags: {
      files: {
        kind: 'parsed',
        parse: String,
        variadic: ',',
        brief:
          'Comma-separated transcend.yml files to merge, in order. At least two files are required.',
        optional: true,
      },
      output: {
        kind: 'parsed',
        parse: String,
        brief: 'Path to write the merged transcend.yml. Must differ from every input file.',
        default: './transcend.yml',
      },
      variables: {
        kind: 'parsed',
        parse: String,
        brief:
          'Variables to template into the YAML files, the same as inventory push. Comma-separated list of key:value pairs.',
        default: '',
      },
      dryRun: {
        ...projectDryRunParameter,
        brief: 'Show how the output file would change without writing it',
      },
    },
  },
  docs: {
    brief: 'Merge transcend.yml files into one, failing on conflicts',
    fullDescription:
      'Combines several transcend.yml files into a single file. Data flows, cookies, and consent sites merge by their natural identity: a row that appears in two files becomes one row. When two files set different values for the same row — for example different tracking purposes for the same data flow — the command reports every conflict and exits non-zero without writing anything. ' +
      'Use it to build one deployable file from per-site-group files: merge only the groups that are ready for production. No Transcend API key and no network access are needed.',
  },
});
