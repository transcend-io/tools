import { buildExamples } from '../../../lib/docgen/buildExamples.js';
import type { ImportPreferencesCommandFlags } from './impl.js';

const examples = buildExamples<ImportPreferencesCommandFlags>(
  ['consent', 'import-preferences'],
  [
    {
      description: 'Validate a file against a local config without any network calls',
      flags: {
        auth: '$TRANSCEND_API_KEY',
        file: './preferences.csv',
        configFile: './import-config.json',
        dryRun: true,
      },
    },
    {
      description: 'Import a file with a local config',
      flags: {
        auth: '$TRANSCEND_API_KEY',
        file: './preferences.csv',
        configFile: './import-config.json',
      },
    },
    {
      description: 'Import a file with a saved config and wait for it to finish',
      flags: {
        auth: '$TRANSCEND_API_KEY',
        file: './preferences.csv',
        configId: 'config-123',
        wait: true,
      },
    },
    {
      description: 'Specifying the backend URL, needed for US hosted backend infrastructure',
      flags: {
        auth: '$TRANSCEND_API_KEY',
        file: './preferences.csv',
        configFile: './import-config.json',
        transcendUrl: 'https://api.us.transcend.io',
      },
    },
  ],
);

export default `Pass exactly one of \`--configFile\` or \`--configId\`. The config must set \`skipWorkflowTriggers\` explicitly, either in the JSON file or in the saved config.

Files can be up to 5 GiB. The command streams the file, profiles the first 1,000 rows, validates every row locally when a config file is given, and uploads parts of 5,000 rows to Sombra one at a time. Each part carries the header row.

#### Examples

${examples}

#### Exit codes

- \`0\`: Dry run valid, import ready, or waited import completed.
- \`2\`: Usage, config, validation, or upload error. The import needs input when it was created.
- \`3\`: Timed out waiting for the import to finish.
- \`4\`: Waited import ended in COMPLETED_WITH_ERRORS, FAILED, or CANCELLED.`;
