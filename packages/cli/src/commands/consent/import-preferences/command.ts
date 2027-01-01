import { buildCommand, numberParser } from '@stricli/core';
import { ScopeName } from '@transcend-io/privacy-types';

import {
  createAuthParameter,
  createSombraAuthParameter,
  createTranscendUrlParameter,
} from '../../../lib/cli/common-parameters.js';

export const importPreferencesCommand = buildCommand({
  loader: async () => {
    const { importPreferences } = await import('./impl.js');
    return importPreferences;
  },
  parameters: {
    flags: {
      auth: createAuthParameter({
        scopes: [
          ScopeName.ManageStoredPreferences,
          ScopeName.ViewManagedConsentDatabaseAdminApi,
          ScopeName.ViewPreferenceStoreSettings,
          ScopeName.ViewRequestIdentitySettings,
        ],
      }),
      sombraAuth: createSombraAuthParameter(),
      transcendUrl: createTranscendUrlParameter(),
      file: {
        kind: 'parsed',
        parse: String,
        brief: 'Path to a single preference CSV file to import (maximum 5 GiB)',
      },
      configFile: {
        kind: 'parsed',
        parse: String,
        brief:
          'Path to a preference import config JSON file. The config must set skipWorkflowTriggers explicitly. Mutually exclusive with --configId.',
        optional: true,
      },
      configId: {
        kind: 'parsed',
        parse: String,
        brief:
          'ID of a saved import config on the server. Mutually exclusive with --configFile. Local validation is skipped without a config file.',
        optional: true,
      },
      dryRun: {
        kind: 'boolean',
        brief: 'Profile and validate the file only. No network calls are made.',
        default: false,
      },
      wait: {
        kind: 'boolean',
        brief: 'Poll the import status after completion until it reaches a terminal state.',
        default: false,
      },
      pollIntervalSeconds: {
        kind: 'parsed',
        parse: numberParser,
        brief: 'Seconds between status polls when --wait is set',
        default: '10',
      },
      timeoutMinutes: {
        kind: 'parsed',
        parse: numberParser,
        brief: 'Give up waiting after this many minutes. Only used with --wait.',
        optional: true,
      },
      reportFile: {
        kind: 'parsed',
        parse: String,
        brief:
          'Write a JSON validation report to this path. Defaults to ./preference-import-report.json on dry runs and when the import needs input.',
        optional: true,
      },
    },
  },
  docs: {
    brief: 'Import a preference CSV through the managed import flow',
    fullDescription: `Import a preference CSV through the managed import flow.

The command profiles the first 1,000 rows, validates every row against the
import config, uploads parts of 5,000 rows to Sombra, and completes the
import. Every part carries the header row. Parts upload one at a time.

Pass exactly one of --configFile (a PreferenceImportConfig JSON file) or
--configId (a saved config on the server). With --configId the command
skips local validation and the server validates each part instead.

Use --dryRun to profile and validate only. No network calls are made.
Use --wait to poll until the import finishes.`,
  },
});
