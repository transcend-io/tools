import { buildCommand } from '@stricli/core';

import { buildExampleCommand } from '../../../lib/docgen/buildExamples.js';
import type { PushCommandFlags } from '../push/impl.js';
import type { CsvToYmlCommandFlags } from './impl.js';

export const csvToYmlCommand = buildCommand({
  loader: async () => {
    const { csvToYml } = await import('./impl.js');
    return csvToYml;
  },
  parameters: {
    flags: {
      input: {
        kind: 'parsed',
        parse: String,
        brief: 'Folder that holds the filled-in CSV templates',
        default: './',
      },
      output: {
        kind: 'parsed',
        parse: String,
        brief: 'Path to the output transcend.yml to write to',
        default: './transcend.yml',
      },
    },
  },
  docs: {
    brief: 'Convert data mapping CSV templates to transcend.yml',
    fullDescription: `Convert a data map kept in spreadsheets into a transcend.yml file that \`transcend inventory push\` can sync.

The input folder can hold any of these files. Missing files and files with only a header row are skipped:
business-entities.csv, vendors.csv, data-systems.csv, data-points.csv, processing-activities.csv

Download the templates and read the column rules at https://docs.transcend.io/docs/data-inventory/import-data-mapping-spreadsheets

- Column names match transcend.yml fields.
- List cells use a semicolon between values, such as \`Acme Inc.; Acme GmbH\`.
- Category and purpose cells pair the type with a name, such as \`CONTACT:Email; MARKETING:Email Marketing\`.
- Files may use a comma or a semicolon as the column delimiter.

The command stops at the first invalid cell and prints the file, row, and column to fix.

1. Run:

   ${buildExampleCommand<CsvToYmlCommandFlags>(
     ['inventory', 'csv-to-yml'],
     {
       input: './templates',
       output: './transcend.yml',
     },
     { argsIndent: 5 },
   )}

2. Preview the changes, then run again without \`--dryRun\`:

   ${buildExampleCommand<PushCommandFlags>(
     ['inventory', 'push'],
     {
       auth: '$TRANSCEND_API_KEY',
       file: './transcend.yml',
       dryRun: true,
     },
     { argsIndent: 5 },
   )}`,
  },
});
