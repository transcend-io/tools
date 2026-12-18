import { getOperationAST, type DocumentNode } from 'graphql';
import type { GraphQLClient } from 'graphql-request';
import { describe, expect, it, vi, type Mock } from 'vitest';

import { syncConsentManagerExperiences } from '../../consent/syncConsentManager.js';
import { TranscendPullResource } from '../enums.js';
import { pullTranscendConfiguration } from '../pullTranscendConfiguration.js';

/** Load option as the API returns it */
type LoadOptionNode = {
  /** Load option name */
  name: string;
  /** Load option value */
  value: string;
};

/** Warning as the API returns it */
type LoadOptionWarningNode = {
  /** Load option name */
  name: string;
  /** What will happen with this load option */
  message: string;
};

/**
 * Build a mocked GraphQL client that answers by operation name
 *
 * @param remoteLoadOptions - Load options already set on the remote "GDPR" experience
 * @param warnings - Warnings the create and update mutations return
 * @returns The client and the mutation inputs it received, by operation name
 */
function buildClient(
  remoteLoadOptions: LoadOptionNode[],
  warnings: LoadOptionWarningNode[] = [],
): {
  /** Mocked client */
  client: GraphQLClient;
  /** Mutation inputs received, keyed by operation name */
  inputs: Record<string, Record<string, unknown>>;
} {
  const inputs: Record<string, Record<string, unknown>> = {};
  const request = vi.fn(async (document: unknown, variables?: Record<string, unknown>) => {
    // Documents are either gql strings or parsed DocumentNodes
    const operation =
      typeof document === 'string'
        ? (document.match(/(?:query|mutation)\s+(\w+)/)?.[1] ?? '')
        : (getOperationAST(document as DocumentNode)?.name?.value ?? '');
    switch (operation) {
      case 'TranscendCliFetchConsentManagerId':
        return { consentManager: { consentManager: { id: 'bundle-1' } } };
      case 'TranscendCliFetchConsentManager':
        return {
          consentManager: {
            consentManager: {
              id: 'bundle-1',
              bundleURL: 'https://cdn.transcend.io/cm/prod/airgap.js',
              testBundleURL: 'https://cdn.transcend.io/cm-test/prod/airgap.js',
              configuration: { domains: ['example.com'] },
            },
          },
        };
      case 'TranscendCliExperiences':
        return {
          experiences: {
            totalCount: 1,
            nodes: [
              {
                id: 'experience-1',
                name: 'GDPR',
                displayName: 'GDPR',
                regions: [{ country: 'EU' }],
                operator: 'IN',
                displayPriority: 1,
                onConsentExpiry: 'Prompt',
                consentExpiry: 12,
                viewState: 'QuickOptions',
                purposes: [],
                optedOutPurposes: [],
                browserLanguages: [],
                browserTimeZones: [],
                loadOptions: remoteLoadOptions,
              },
            ],
          },
        };
      case 'TranscendCliPurposes':
        return { purposes: { nodes: [], totalCount: 0 } };
      case 'TranscendCliConsentUiVariants':
        return { consentUiVariants: { nodes: [], totalCount: 0 } };
      case 'TranscendCliConsentUiThemes':
        return { consentUiThemes: { nodes: [], totalCount: 0 } };
      case 'TranscendCliFetchConsentManagerTheme':
        return { consentManagerTheme: { theme: { primaryColor: '#000', fontColor: '#fff' } } };
      case 'TranscendCliFetchAirgapBundlePrefixModules':
        return { airgapBundleAirgapPrefixModules: { nodes: [], totalCount: 0 } };
      case 'TranscendCliUpdateConsentExperience':
        inputs[operation] = variables?.input as Record<string, unknown>;
        return { updateExperience: { clientMutationId: null, loadOptionWarnings: warnings } };
      case 'TranscendCliCreateConsentExperience':
        inputs[operation] = variables?.input as Record<string, unknown>;
        return { createExperience: { clientMutationId: null, loadOptionWarnings: warnings } };
      default:
        throw new Error(`Unexpected operation: ${operation}`);
    }
  });
  return { client: { request } as unknown as GraphQLClient, inputs };
}

/** Logger method that records its calls */
type LogMethod = Mock<(...args: unknown[]) => void>;

/**
 * Build a logger that records its calls
 *
 * @returns Logger with mocked methods
 */
function buildLogger(): {
  /** Info */
  info: LogMethod;
  /** Warn */
  warn: LogMethod;
  /** Error */
  error: LogMethod;
  /** Debug */
  debug: LogMethod;
} {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };
}

const pullOptions = {
  pageSize: 50,
  debug: false,
  dataSiloIds: [],
  integrationNames: [],
  resources: [TranscendPullResource.ConsentManager],
};

describe('consent experience loadOptions pull', () => {
  it('writes load options as a map keyed by name', async () => {
    const { client } = buildClient([
      { name: 'prompt', value: '2' },
      { name: 'privacyCenter', value: 'https://privacy.example.com/eu' },
    ]);

    const result = await pullTranscendConfiguration(client, pullOptions);

    expect(result['consent-manager']?.experiences?.[0]?.loadOptions).toEqual({
      prompt: '2',
      privacyCenter: 'https://privacy.example.com/eu',
    });
  });

  it('omits loadOptions when the experience has none', async () => {
    const { client } = buildClient([]);

    const result = await pullTranscendConfiguration(client, pullOptions);

    expect(result['consent-manager']?.experiences?.[0]).toBeDefined();
    expect(result['consent-manager']?.experiences?.[0]?.loadOptions).toBeUndefined();
  });
});

describe('consent experience loadOptions push', () => {
  it('sends the map as a name and value list when updating an experience', async () => {
    const { client, inputs } = buildClient([]);

    await syncConsentManagerExperiences(
      client,
      [{ name: 'GDPR', loadOptions: { prompt: '2', notARealOption: 'x' } }],
      [],
      { logger: buildLogger() },
    );

    expect(inputs.TranscendCliUpdateConsentExperience?.loadOptions).toEqual([
      { name: 'prompt', value: '2' },
      { name: 'notARealOption', value: 'x' },
    ]);
  });

  it('sends load options when creating an experience', async () => {
    const { client, inputs } = buildClient([]);

    await syncConsentManagerExperiences(
      client,
      [
        {
          name: 'CPRA',
          regions: [{ country: 'US', countrySubDivision: 'US-CA' }],
          displayPriority: 2,
          loadOptions: { prompt: '1' },
        },
      ],
      [],
      { logger: buildLogger() },
    );

    expect(inputs.TranscendCliCreateConsentExperience?.loadOptions).toEqual([
      { name: 'prompt', value: '1' },
    ]);
  });

  it('leaves remote load options untouched when the yaml omits them', async () => {
    const { client, inputs } = buildClient([{ name: 'prompt', value: '2' }]);

    await syncConsentManagerExperiences(client, [{ name: 'GDPR' }], [], {
      logger: buildLogger(),
    });

    expect(inputs.TranscendCliUpdateConsentExperience).toBeDefined();
    expect(inputs.TranscendCliUpdateConsentExperience?.loadOptions).toBeUndefined();
  });

  it('clears remote load options when the yaml sets an empty map', async () => {
    const { client, inputs } = buildClient([{ name: 'prompt', value: '2' }]);

    await syncConsentManagerExperiences(client, [{ name: 'GDPR', loadOptions: {} }], [], {
      logger: buildLogger(),
    });

    expect(inputs.TranscendCliUpdateConsentExperience?.loadOptions).toEqual([]);
  });

  it('logs each warning the API returns, prefixed with the experience name', async () => {
    const { client } = buildClient(
      [],
      [
        { name: 'telemetry', message: 'Load option "telemetry" has no effect per experience.' },
        { name: 'notARealOption', message: 'Load option "notARealOption" is not recognized.' },
      ],
    );
    const logger = buildLogger();

    await syncConsentManagerExperiences(
      client,
      [{ name: 'GDPR', loadOptions: { telemetry: 'off', notARealOption: 'x' } }],
      [],
      { logger },
    );

    expect(logger.warn.mock.calls.map(([message]) => message)).toEqual([
      'Consent experience "GDPR": Load option "telemetry" has no effect per experience.',
      'Consent experience "GDPR": Load option "notARealOption" is not recognized.',
    ]);
  });

  it('logs no warnings when the API returns none', async () => {
    const { client } = buildClient([]);
    const logger = buildLogger();

    await syncConsentManagerExperiences(
      client,
      [{ name: 'GDPR', loadOptions: { prompt: '2' } }],
      [],
      { logger },
    );

    expect(logger.warn).not.toHaveBeenCalled();
  });
});
