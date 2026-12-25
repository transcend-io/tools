import { TR_PULL_RESOURCE_SCOPE_MAP } from '@transcend-io/sdk';

import { buildExamples } from '../../../lib/docgen/buildExamples.js';
import { createPullResourceScopesTable } from '../../../lib/docgen/createPullResourceScopesTable.js';
import { CONSENT_AS_CODE_PULL_RESOURCES, type ConsentInitCommandFlags } from './impl.js';

const examples = buildExamples<ConsentInitCommandFlags>(
  ['consent', 'init'],
  [
    {
      description: 'Scaffold ./transcend.yml for the organization tied to the API key',
      flags: {
        auth: '$TRANSCEND_API_KEY',
      },
    },
    {
      description: 'Write to a custom path',
      flags: {
        auth: '$TRANSCEND_API_KEY',
        file: './config/transcend.yml',
      },
    },
    {
      description: 'Replace an existing transcend.yml',
      flags: {
        auth: '$TRANSCEND_API_KEY',
        force: true,
      },
    },
  ],
);

export default `#### Examples

${examples}

#### Scopes

${createPullResourceScopesTable(TR_PULL_RESOURCE_SCOPE_MAP, CONSENT_AS_CODE_PULL_RESOURCES)}
`;
