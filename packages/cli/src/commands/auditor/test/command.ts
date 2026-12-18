import { buildCommand, numberParser } from '@stricli/core';
import { ScopeName } from '@transcend-io/privacy-types';

import {
  createAuthParameter,
  createTranscendUrlParameter,
} from '../../../lib/cli/common-parameters.js';

export const testCommand = buildCommand({
  loader: async () => {
    const { test } = await import('./impl.js');
    return test;
  },
  parameters: {
    flags: {
      auth: createAuthParameter({
        scopes: [ScopeName.ExecuteAuditor],
      }),
      transcendUrl: createTranscendUrlParameter(),
      file: {
        kind: 'parsed',
        parse: String,
        brief: 'Path to the YAML file that defines the Web Auditor tests',
        default: './transcend.yml',
      },
      title: {
        kind: 'parsed',
        parse: String,
        brief:
          'Only run the test with this title. Repeat the flag or separate titles with commas to run several tests.',
        variadic: ',',
        optional: true,
      },
      concurrency: {
        kind: 'parsed',
        parse: numberParser,
        brief: 'How many tests may run at the same time',
        default: '3',
      },
      timeoutMinutes: {
        kind: 'parsed',
        parse: numberParser,
        brief: 'How long to wait for one run to finish, in minutes',
        default: '10',
      },
      reportFile: {
        kind: 'parsed',
        parse: String,
        brief: 'Write a JSON report of the results to this path',
        optional: true,
      },
    },
  },
  docs: {
    brief: 'Run Web Auditor tests defined in transcend.yml',
    fullDescription:
      'Runs each selected `web-auditor-tests` entry through the Web Auditor, waits for the run to finish, and checks its assertions against the failing findings. Prints one summary line per test with a link to the run. Exits non-zero when any test fails or errors, so CI can gate on audit results. Tests with a `schedule` block do not need one to run here: every entry in the file can run on demand.',
  },
});
