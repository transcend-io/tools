import { buildExamples } from '../../../lib/docgen/buildExamples.js';
import type { CsvToYmlCommandFlags } from './impl.js';

const examples = buildExamples<CsvToYmlCommandFlags>(
  ['inventory', 'csv-to-yml'],
  [
    {
      description: 'Convert the CSV templates in the current folder to ./transcend.yml',
      flags: {},
    },
    {
      description: 'With file locations',
      flags: {
        input: './templates',
        output: './templates/transcend.yml',
      },
    },
  ],
);

export default `#### Examples

${examples}`;
