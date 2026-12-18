import { InitialViewState, OnConsentExpiry } from '@transcend-io/airgap.js-types';
import {
  type ConsentManageExperienceInput,
  type ConsentManagerInput,
} from '@transcend-io/privacy-types';
import { map, type Logger } from '@transcend-io/utils';
import { GraphQLClient } from 'graphql-request';
import { keyBy } from 'lodash-es';

import { makeGraphQLRequest, NOOP_LOGGER } from '../api/makeGraphQLRequest.js';
import { fetchAllPurposes } from '../preference-management/fetchAllPurposes.js';
import { fetchConsentManagerExperiences } from './fetchConsentManagerExperiences.js';
import { fetchConsentManagerId } from './fetchConsentManagerId.js';
import { fetchPrivacyCenterId } from './fetchPrivacyCenterId.js';
import {
  UPDATE_CONSENT_MANAGER_DOMAINS,
  CREATE_CONSENT_MANAGER,
  UPDATE_LOAD_OPTIONS,
  UPDATE_CONSENT_MANAGER_PARTITION,
  UPDATE_CONSENT_MANAGER_VERSION,
  TOGGLE_TELEMETRY_PARTITION_STRATEGY,
  TOGGLE_UNKNOWN_COOKIE_POLICY,
  TOGGLE_CONSENT_MANAGER_ENFORCEMENT,
  TOGGLE_CONSENT_PRECEDENCE,
  TOGGLE_UNKNOWN_REQUEST_POLICY,
  UPDATE_CONSENT_MANAGER_THEME,
  UPDATE_CONSENT_MANAGER_DEPLOYMENT_WEBHOOK,
} from './gqls/consentManager.js';
import {
  UPDATE_CONSENT_EXPERIENCE,
  CREATE_CONSENT_EXPERIENCE,
  type TranscendCliCreateConsentExperienceResponse,
  type TranscendCliUpdateConsentExperienceResponse,
  type TranscendExperienceLoadOptionWarningGql,
} from './gqls/experiences.js';
import {
  syncConsentUiThemes,
  syncConsentUiVariants,
  type SyncedConsentUiVariant,
} from './syncConsentUi.js';
import { fetchPartitions } from './syncPartitions.js';

const PURPOSES_LINK = 'https://app.transcend.io/consent-manager/regional-experiences/purposes';

/**
 * Log the load option warnings the API returned for one experience.
 * The experience is still saved, so these are warnings and not errors.
 *
 * @param logger - Logger
 * @param experienceName - Name of the experience the warnings belong to
 * @param warnings - Warnings returned by the create or update mutation
 */
function logLoadOptionWarnings(
  logger: Logger,
  experienceName: string,
  warnings: TranscendExperienceLoadOptionWarningGql[],
): void {
  warnings.forEach(({ message }) => {
    logger.warn(`Consent experience "${experienceName}": ${message}`);
  });
}

/**
 * Sync consent manager experiences up to Transcend
 *
 * @param client - GraphQL client
 * @param experiences - The experience inputs
 * @param syncedVariants - Variants synced by syncConsentUiVariants, used to resolve consentUiVariantSlug
 * @param options - Options
 */
export async function syncConsentManagerExperiences(
  client: GraphQLClient,
  experiences: ConsentManageExperienceInput[],
  syncedVariants: SyncedConsentUiVariant[],
  options: {
    /** Logger instance */
    logger?: Logger;
  } = {},
): Promise<void> {
  const { logger = NOOP_LOGGER } = options;

  const existingExperiences = await fetchConsentManagerExperiences(client, {
    logger,
  });
  const experienceLookup = keyBy(existingExperiences, 'name');

  const purposes = await fetchAllPurposes(client, { logger });
  const purposeLookup = keyBy(purposes, 'trackingType');

  const syncedVariantBySlug = keyBy(syncedVariants, 'slug');

  await map(
    experiences,
    async (exp, ind) => {
      const purposeIds = exp.purposes?.map((purpose, ind2) => {
        const existingPurpose = purposeLookup[purpose.trackingType];
        if (!existingPurpose) {
          throw new Error(
            `Invalid purpose trackingType provided at consentManager.experiences[${ind}].purposes[${ind2}]: ` +
              `${purpose.trackingType}. See list of valid purposes ${PURPOSES_LINK}`,
          );
        }
        return existingPurpose.id;
      });
      const optedOutPurposeIds = exp.optedOutPurposes?.map((purpose, ind2) => {
        const existingPurpose = purposeLookup[purpose.trackingType];
        if (!existingPurpose) {
          throw new Error(
            `Invalid purpose trackingType provided at consentManager.experiences[${ind}].optedOutPurposes[${ind2}]: ` +
              `${purpose.trackingType}. See list of valid purposes ${PURPOSES_LINK}`,
          );
        }
        return existingPurpose.id;
      });

      const remoteConsentUiVariantId = exp.consentUiVariantSlug
        ? syncedVariantBySlug[exp.consentUiVariantSlug]?.id
        : undefined;
      // Omitted in yaml leaves the remote load options untouched; an empty map clears them
      const loadOptions = exp.loadOptions
        ? Object.entries(exp.loadOptions).map(([name, value]) => ({ name, value }))
        : undefined;
      const existingExperience = experienceLookup[exp.name];
      if (existingExperience) {
        const {
          updateExperience: { loadOptionWarnings },
        } = await makeGraphQLRequest<TranscendCliUpdateConsentExperienceResponse>(
          client,
          UPDATE_CONSENT_EXPERIENCE,
          {
            variables: {
              input: {
                id: existingExperience.id,
                name: exp.displayName,
                regions: exp.regions,
                operator: exp.operator,
                onConsentExpiry: exp.onConsentExpiry,
                consentExpiry: exp.consentExpiry,
                displayPriority:
                  exp.displayPriority !== existingExperience.displayPriority
                    ? exp.displayPriority
                    : undefined,
                viewState: exp.viewState,
                purposes: purposeIds,
                optedOutPurposes: optedOutPurposeIds,
                browserLanguages: exp.browserLanguages,
                browserTimeZones: exp.browserTimeZones,
                loadOptions,
                ...(remoteConsentUiVariantId
                  ? { consentUiVariantId: remoteConsentUiVariantId }
                  : {}),
              },
            },
            logger,
          },
        );
        logLoadOptionWarnings(logger, exp.name, loadOptionWarnings);
        logger.info(`Successfully synced consent experience "${exp.name}"!`);
      } else {
        const {
          createExperience: { loadOptionWarnings },
        } = await makeGraphQLRequest<TranscendCliCreateConsentExperienceResponse>(
          client,
          CREATE_CONSENT_EXPERIENCE,
          {
            variables: {
              input: {
                name: exp.name,
                displayName: exp.displayName,
                regions: exp.regions,
                operator: exp.operator,
                onConsentExpiry: exp.onConsentExpiry || OnConsentExpiry.Prompt,
                consentExpiry: exp.consentExpiry,
                displayPriority: exp.displayPriority,
                viewState: exp.viewState || InitialViewState.Hidden,
                purposes: purposeIds || [],
                optedOutPurposes: optedOutPurposeIds || [],
                browserLanguages: exp.browserLanguages,
                browserTimeZones: exp.browserTimeZones,
                loadOptions,
                ...(remoteConsentUiVariantId
                  ? { consentUiVariantId: remoteConsentUiVariantId }
                  : {}),
              },
            },
            logger,
          },
        );
        logLoadOptionWarnings(logger, exp.name, loadOptionWarnings);
        logger.info(`Successfully created consent experience "${exp.name}"!`);
      }
    },
    {
      concurrency: 10,
    },
  );
}

/**
 * Sync the consent manager
 *
 * @param client - GraphQL client
 * @param consentManager - The consent manager input
 * @param options - Options
 */
export async function syncConsentManager(
  client: GraphQLClient,
  consentManager: ConsentManagerInput,
  options: {
    /** Logger instance */
    logger?: Logger;
  } = {},
): Promise<void> {
  const { logger = NOOP_LOGGER } = options;
  let airgapBundleId: string;

  try {
    airgapBundleId = await fetchConsentManagerId(client, {
      logger,
      maxRequests: 1,
    });
  } catch (err) {
    // TODO: https://transcend.height.app/T-23778
    if ((err as Error).message.includes('AirgapBundle not found')) {
      const privacyCenterId = await fetchPrivacyCenterId(client, {
        logger,
      });

      const { createConsentManager } = await makeGraphQLRequest<{
        /** Create consent manager */
        createConsentManager: {
          /** Consent manager */
          consentManager: {
            /** ID */
            id: string;
          };
        };
      }>(client, CREATE_CONSENT_MANAGER, {
        variables: { privacyCenterId },
        logger,
      });
      airgapBundleId = createConsentManager.consentManager.id;
    } else {
      throw err;
    }
  }

  if (consentManager.domains) {
    await makeGraphQLRequest(client, UPDATE_CONSENT_MANAGER_DOMAINS, {
      variables: { domains: consentManager.domains, airgapBundleId },
      logger,
    });
  }

  if (consentManager.partition) {
    const partitions = await fetchPartitions(client, { logger });
    const partitionToUpdate = partitions.find((part) => part.name === consentManager.partition);
    if (!partitionToUpdate) {
      throw new Error(
        `Partition "${consentManager.partition}" not found. Please create the partition first.`,
      );
    }
    await makeGraphQLRequest(client, UPDATE_CONSENT_MANAGER_PARTITION, {
      variables: { partitionId: partitionToUpdate.id, airgapBundleId },
      logger,
    });
  }

  if (consentManager.version) {
    await makeGraphQLRequest(client, UPDATE_CONSENT_MANAGER_VERSION, {
      variables: { airgapBundleId, version: consentManager.version },
      logger,
    });
  }

  if (consentManager.signedIabAgreement || consentManager.auditAnonymousConsent) {
    await makeGraphQLRequest(client, UPDATE_LOAD_OPTIONS, {
      variables: {
        input: {
          id: airgapBundleId,
          ...(consentManager.signedIabAgreement
            ? { signedIabAgreement: consentManager.signedIabAgreement }
            : {}),
          // The backend load option is `auditConsent`; the transcend.yml key is `auditAnonymousConsent`.
          ...(consentManager.auditAnonymousConsent
            ? { auditConsent: consentManager.auditAnonymousConsent }
            : {}),
        },
      },
      logger,
    });
  }

  if (consentManager.unknownRequestPolicy) {
    await makeGraphQLRequest(client, TOGGLE_UNKNOWN_REQUEST_POLICY, {
      variables: {
        input: {
          id: airgapBundleId,
          unknownRequestPolicy: consentManager.unknownRequestPolicy,
        },
      },
      logger,
    });
  }

  if (consentManager.unknownCookiePolicy) {
    await makeGraphQLRequest(client, TOGGLE_UNKNOWN_COOKIE_POLICY, {
      variables: {
        input: {
          id: airgapBundleId,
          unknownCookiePolicy: consentManager.unknownCookiePolicy,
        },
      },
      logger,
    });
  }

  if (consentManager.telemetryPartitioning) {
    await makeGraphQLRequest(client, TOGGLE_TELEMETRY_PARTITION_STRATEGY, {
      variables: {
        input: {
          id: airgapBundleId,
          strategy: consentManager.telemetryPartitioning,
        },
      },
      logger,
    });
  }

  if (consentManager.consentPrecedence) {
    await makeGraphQLRequest(client, TOGGLE_CONSENT_PRECEDENCE, {
      variables: {
        input: {
          id: airgapBundleId,
          consentPrecedence: consentManager.consentPrecedence,
        },
      },
      logger,
    });
  }

  if (consentManager.reportOnly !== undefined) {
    await makeGraphQLRequest(client, TOGGLE_CONSENT_MANAGER_ENFORCEMENT, {
      variables: {
        input: {
          id: airgapBundleId,
          off: consentManager.reportOnly,
        },
      },
      logger,
    });
  }

  if (
    consentManager.consentThemes ||
    consentManager.consentVariants ||
    consentManager.experiences
  ) {
    const syncedThemes = consentManager.consentThemes
      ? await syncConsentUiThemes(client, airgapBundleId, consentManager.consentThemes, {
          logger,
        })
      : [];

    const syncedVariants = consentManager.consentVariants
      ? await syncConsentUiVariants(
          client,
          airgapBundleId,
          consentManager.consentVariants,
          syncedThemes,
          { logger },
        )
      : [];

    if (consentManager.experiences) {
      await syncConsentManagerExperiences(client, consentManager.experiences, syncedVariants, {
        logger,
      });
    }
  }

  if (consentManager.theme) {
    await makeGraphQLRequest(client, UPDATE_CONSENT_MANAGER_THEME, {
      variables: {
        input: {
          airgapBundleId,
          ...consentManager.theme,
        },
      },
      logger,
    });
  }

  if (consentManager.webhookUrl !== undefined || consentManager.webhookHeaders !== undefined) {
    const webhookInput: {
      webhookUrl?: string;
      headers?: ConsentManagerInput['webhookHeaders'];
    } = {};
    if (consentManager.webhookUrl !== undefined) {
      webhookInput.webhookUrl = consentManager.webhookUrl;
    }
    if (consentManager.webhookHeaders !== undefined) {
      webhookInput.headers = consentManager.webhookHeaders;
    }
    await makeGraphQLRequest(client, UPDATE_CONSENT_MANAGER_DEPLOYMENT_WEBHOOK, {
      variables: {
        airgapBundleId,
        input: webhookInput,
      },
      logger,
    });
    logger.info('Successfully synced consent manager deployment webhook');
  }

  // TODO: https://transcend.height.app/T-23875
  //  syncEndpoint: string;
  // TODO: https://transcend.height.app/T-23919
  //  syncGroups: string;
}
