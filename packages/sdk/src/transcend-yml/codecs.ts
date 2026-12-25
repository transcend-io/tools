import { UserPrivacySignalEnum } from '@transcend-io/airgap.js-types';
import { LOCALE_KEY } from '@transcend-io/internationalization';
import {
  ConsentManagerConnectionStatus,
  CustomSiloConnectionStrategy,
  DataProcessingAgreementStatus,
  HasPersonalDataStatus,
  PrivacyRequestConnectionStatus,
  TemplateProduct,
  TemplateType,
  DataCategoryType,
  EnricherType,
  ProcessingPurpose,
  RequestAction,
  ComparisonOperator,
  RequestActionObjectResolver,
  AssessmentSyncColumn,
  RetentionScheduleType,
  AssessmentQuestionType,
  DataFlowScope,
  PromptAVendorEmailSendType,
  RetentionScheduleOperation,
  AssessmentsDisplayLogicAction,
  DefaultConsentOption,
  LogicOperator,
  AssessmentSyncModel,
  AssessmentQuestionSubType,
  ConsentTrackerStatus,
  AttributeKeyType,
  PromptAVendorEmailCompletionLinkType,
  RegionDetectionMethod,
  PreflightRequestStatus,
  AttributeSupportedResourceType,
  SubDataPointDataSubCategoryGuessStatus,
  CodePackageType,
  ActionItemPriorityOverride,
  ActionItemCode,
  ScopeName,
  TranscendProduct,
  PrivacyCenterComponentStyles,
  PrivacyCenterTextStyles,
  PreferenceStoreAuthLevel,
  ConfigurableColorPaletteColor,
  PrivacyCenterFooterLayout,
  AssessmentFormTemplateStatus,
  AssessmentFormStatus,
  AssessmentFormTemplateSource,
  UnstructuredSubDataPointRecommendationStatus,
  PreferenceTopicType,
  Controllership,
  RetentionType,
  DataProtectionImpactAssessmentStatus,
  WorkflowConfigVisibility,
  WorkflowConfigType,
  CollectDataSubjectRegions,
  DataSubjectClass,
  LocaleCodec,
  PolicyType,
  ConsentManageExperienceInput,
  ConsentManagerInput,
  ConsentManagerPrefixModuleInput,
  RegionInput,
  WebhookHeader,
  IsoCountryCodeCodec,
  IsoCountrySubdivisionCodeCodec,
  AuditorColorScheme,
  AuditorRegion,
  FindingClass,
  FindingSeverity,
} from '@transcend-io/privacy-types';
import { applyEnum, valuesOf } from '@transcend-io/type-utils';
// eslint-disable-next-line eslint-comments/disable-enable-pair
/* eslint-disable max-lines */
import * as t from 'io-ts';

const RequestActionCodec = valuesOf(RequestAction, 'RequestAction');
const DataSubjectClassCodec = valuesOf(DataSubjectClass, 'DataSubjectClass');
const ProcessingPurposeCodec = valuesOf(ProcessingPurpose, 'ProcessingPurpose');
const DataCategoryTypeCodec = valuesOf(DataCategoryType, 'DataCategoryType');
const AttributeSupportedResourceTypeCodec = valuesOf(
  AttributeSupportedResourceType,
  'AttributeSupportedResourceType',
);
const IsoCountryOrSubdivisionCodeCodec = t.union(
  [IsoCountryCodeCodec, IsoCountrySubdivisionCodeCodec],
  'IsoCountryOrSubdivisionCode',
);
const DefaultIsoCountryOrSubdivisionCodeCodec = t.union(
  [t.literal('default'), IsoCountryOrSubdivisionCodeCodec],
  'DefaultIsoCountryOrSubdivisionCode',
);
const CodePackageTypeCodec = valuesOf(CodePackageType, 'CodePackageType');
const DataFlowScopeCodec = valuesOf(DataFlowScope, 'DataFlowScope');
const ConsentTrackerStatusCodec = valuesOf(ConsentTrackerStatus, 'ConsentTrackerStatus');
const ComparisonOperatorCodec = valuesOf(ComparisonOperator, 'ComparisonOperator');
const TemplateTypeCodec = valuesOf(TemplateType, 'TemplateType');
const TemplateProductCodec = valuesOf(TemplateProduct, 'TemplateProduct');

const DataProcessingAgreementStatusCodec = valuesOf(
  DataProcessingAgreementStatus,
  'DataProcessingAgreementStatus',
);

const CustomSiloConnectionStrategyCodec = valuesOf(
  CustomSiloConnectionStrategy,
  'CustomSiloConnectionStrategy',
);

const ConsentManagerConnectionStatusCodec = valuesOf(
  ConsentManagerConnectionStatus,
  'ConsentManagerConnectionStatus',
);

const PrivacyRequestConnectionStatusCodec = valuesOf(
  PrivacyRequestConnectionStatus,
  'PrivacyRequestConnectionStatus',
);

const HasPersonalDataStatusCodec = valuesOf(HasPersonalDataStatus, 'HasPersonalDataStatus');

/**
 * Input to define email templates that can be used to communicate to end-users
 * about the status of their requests
 *
 * @see https://docs.transcend.io/docs/privacy-requests/configuring-requests/email-templates
 */
export const TemplateInput = t.intersection([
  t.type({
    /** The title of the template */
    title: t.string,
  }),
  t.partial({
    /** Email subject line */
    subject: t.string,
    /** Template body HTML */
    body: t.string,
    /** Template delivery type */
    type: TemplateTypeCodec,
    /** Product line the template belongs to */
    product: TemplateProductCodec,
  }),
]);

/** Type override */
export type TemplateInput = t.TypeOf<typeof TemplateInput>;

/**
 * Input to define API keys that may be shared across data silos
 * in the data map. When creating new data silos through the yaml
 * cli, it is possible to specify which API key should be associated
 * with the newly created data silo.
 *
 * @see https://docs.transcend.io/docs/authentication
 */
export const ApiKeyInput = t.type({
  /** The display title of the enricher */
  title: t.string,
});

/** Type override */
export type ApiKeyInput = t.TypeOf<typeof ApiKeyInput>;

/**
 * Input to define teams in Transcend
 * Users belong to teams and teams can be assigned to various resources
 *
 * @see https://docs.transcend.io/docs/security/access-control
 */
export const TeamInput = t.intersection([
  t.type({
    /** The display name of the team */
    name: t.string,
    /** Team description */
    description: t.string,
  }),
  t.partial({
    /** SSO department for automated provisioning */
    'sso-department': t.string,
    /** SSO group name for automated provisioning */
    'sso-group': t.string,
    /** SSO title mapping for automated provisioning */
    'sso-title': t.string,
    /** Parent organization team name to link this team to */
    'parent-team-name': t.string,
    /** List of user emails on the team */
    users: t.array(t.string),
    /** List of scopes that the team should have */
    scopes: t.array(valuesOf(ScopeName)),
  }),
]);

/** Type override */
export type TeamInput = t.TypeOf<typeof TeamInput>;

/**
 * Input to define a preflight check (formerly called an "enricher")
 *
 * Define preflight check webhooks that will be executed prior to privacy
 * request workflows. Some examples may include:
 *  - identity enrichment: look up additional identifiers for that user.
 *                         i.e. map an email address to a user ID
 *  - fraud check: auto-cancel requests if the user is flagged for fraudulent behavior
 *  - customer check: auto-cancel request for some custom business criteria
 *
 * @see https://docs.transcend.io/docs/identity-enrichment
 */
export const EnricherInput = t.intersection([
  t.type({
    /** The display title of the preflight check */
    title: t.string,

    /**
     * The names of the identifiers that can be resolved by this preflight check.
     * i.e. email -> [userId, phone, advertisingId]
     */
    'output-identifiers': t.array(t.string),
  }),
  t.partial({
    /** Internal description for why the preflight check is needed */
    description: t.string,
    /** The URL of the preflight check webhook */
    url: t.string,
    /** The type of preflight check */
    type: valuesOf(EnricherType),
    /**
     * The name of the identifier that will be the input to this preflight check.
     * Whenever a privacy request contains this identifier, the webhook will
     * be called with the value of that identifier as input
     */
    'input-identifier': t.string,
    /**
     * A regular expression that can be used to match on for cancellation
     */
    testRegex: t.string,
    /**
     * For looker integration - the title of the looker query to run
     */
    lookerQueryTitle: t.string,
    /**
     * The duration (in ms) that the preflight check should take to execute.
     */
    expirationDuration: t.number,
    /**
     * The status that the preflight check should transfer to when condition is met.
     */
    transitionRequestStatus: valuesOf(PreflightRequestStatus),
    /**
     * For twilio integration - the phone numbers that can be used to send text codes
     */
    phoneNumbers: t.array(t.string),
    /** The list of regions that should trigger the preflight check */
    regionList: t.array(IsoCountryOrSubdivisionCodeCodec),
    /**
     * Specify which data subjects the preflight check should run for
     */
    'data-subjects': t.array(t.string),
    /** Headers to include in the webhook */
    headers: t.array(WebhookHeader),
    /** The privacy actions that the preflight check should run against */
    'privacy-actions': t.array(RequestActionCodec),
    /** Linked data silo title (database enrichers) */
    'data-silo-title': t.string,
    /** SQL query for database enrichers */
    'sql-query': t.string,
    /** Database name for database enrichers */
    'database-name': t.string,
  }),
]);

/** Type override */
export type EnricherInput = t.TypeOf<typeof EnricherInput>;

/** Alias for {@link EnricherInput} */
export const PreflightInput = EnricherInput;

/** Type override */
export type PreflightInput = EnricherInput;

/**
 * The processing purpose for a field
 */
export const ProcessingPurposePreviewInput = t.intersection([
  t.type({
    /** The parent purpose */
    purpose: ProcessingPurposeCodec,
  }),
  t.partial({
    /** User-defined name for this processing purpose sub category */
    name: t.string,
  }),
]);

/** Type override */
export type ProcessingPurposePreviewInput = t.TypeOf<typeof ProcessingPurposePreviewInput>;

/**
 * The data category for a field
 */
export const DataCategoryPreviewInput = t.intersection([
  t.type({
    /** The parent category */
    category: DataCategoryTypeCodec,
  }),
  t.partial({
    /** User-defined name for this sub category */
    name: t.string,
  }),
]);

/** Type override */
export type DataCategoryPreviewInput = t.TypeOf<typeof DataCategoryPreviewInput>;

/**
 * A guessed data category from the content classifier
 */
export const DataCategoryGuessInput = t.intersection([
  t.type({
    /** The parent category */
    category: DataCategoryPreviewInput,
    /** Status of guess */
    status: valuesOf(SubDataPointDataSubCategoryGuessStatus),
    /** Confidence level of guess */
    confidence: t.number,
  }),
  t.partial({
    /** classifier version that produced the guess */
    classifierVersion: t.number,
  }),
]);

/** Type override */
export type DataCategoryGuessInput = t.TypeOf<typeof DataCategoryGuessInput>;

/**
 * A guessed data category from the content classifier
 */
export const DataCategoryRecommendationInput = t.intersection([
  t.type({
    /** The parent category */
    category: DataCategoryPreviewInput,
    /** Status of guess */
    status: valuesOf(UnstructuredSubDataPointRecommendationStatus),
    /** Confidence level of guess */
    confidence: t.number,
  }),
  t.partial({
    /** classifier version that produced the guess */
    classifierVersion: t.number,
  }),
]);

/** Type override */
export type DataCategoryRecommendationInput = t.TypeOf<typeof DataCategoryRecommendationInput>;

export const AttributeValueInput = t.intersection([
  t.type({
    /** Name of attribute value */
    name: t.string,
  }),
  t.partial({
    /** Description */
    description: t.string,
    /** Color */
    color: t.string,
  }),
]);

/** Type override */
export type AttributeValueInput = t.TypeOf<typeof AttributeValueInput>;

export const AttributeInput = t.intersection([
  t.type({
    /** Name of attribute */
    name: t.string,
    /** Type of attribute */
    type: valuesOf(AttributeKeyType),
  }),
  t.partial({
    /** Description of attribute */
    description: t.string,
    /** Resource types that the attribute is enabled on */
    resources: t.array(AttributeSupportedResourceTypeCodec),
    /** Values of attribute */
    values: t.array(AttributeValueInput),
  }),
]);

/** Type override */
export type AttributeInput = t.TypeOf<typeof AttributeInput>;

export const AttributePreview = t.type({
  /** Attribute key */
  key: t.string,
  /** Attribute values */
  values: t.array(t.string),
});

/** Type override */
export type AttributePreview = t.TypeOf<typeof AttributePreview>;

/**
 * Vendor type definition.
 */
export const VendorInput = t.intersection([
  t.type({
    /** Title of vendor */
    title: t.string,
  }),
  t.partial({
    /** Description of vendor */
    description: t.string,
    /** DPA link */
    dataProcessingAgreementLink: t.string,
    /** Contract email */
    contactName: t.string,
    /** Contract phone */
    contactPhone: t.string,
    /** Address */
    address: t.string,
    /** Headquarters country */
    headquarterCountry: IsoCountryCodeCodec,
    /** Headquarters subdivision */
    headquarterSubDivision: IsoCountrySubdivisionCodeCodec,
    /** Website URL */
    websiteUrl: t.string,
    /** Business entity */
    businessEntity: t.string,
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this vendor
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this vendor
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
  }),
]);

/**
 * Type override
 */
export type VendorInput = t.TypeOf<typeof VendorInput>;

/**
 * DataCategory type definition.
 */
export const DataCategoryInput = t.intersection([
  t.type({
    /** Name of data category */
    name: t.string,
    /** Type of data category */
    category: DataCategoryTypeCodec,
  }),
  t.partial({
    /** Description of data category */
    description: t.string,
    /** Regex for data category */
    regex: t.string,
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this data category
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this data category.
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
  }),
]);

/**
 * Type override
 */
export type DataCategoryInput = t.TypeOf<typeof DataCategoryInput>;

/**
 * ProcessingPurpose type definition.
 */
export const ProcessingPurposeInput = t.intersection([
  t.type({
    /** Name of processing purpose */
    name: t.string,
    /** Type of processing purpose */
    purpose: ProcessingPurposeCodec,
  }),
  t.partial({
    /** Description of processing purpose */
    description: t.string,
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this processing purpose
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this processing purpose.
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
  }),
]);

/**
 * Type override
 */
export type ProcessingPurposeInput = t.TypeOf<typeof ProcessingPurposeInput>;

/**
 * Annotate specific fields within a datapoint. These are often database table columns.
 * Fields can also be a JSON object or separate file.
 */
export const FieldInput = t.intersection([
  t.type({
    /** The unique key of the field. When a database, this is the column name. */
    key: t.string,
  }),
  t.partial({
    /** The display title of the field */
    title: t.string,
    /** Description of the field */
    description: t.union([t.string, t.null]),
    /**
     * What is the purpose of processing for this datapoint/table?
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/objects.ts
     */
    purposes: t.array(ProcessingPurposePreviewInput),
    /**
     * The category of personal data for this datapoint
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/objects.ts
     */
    categories: t.array(DataCategoryPreviewInput),
    /**
     * The category of personal data that have been guessed by the classifier this datapoint
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/objects.ts
     */
    'guessed-categories': t.array(DataCategoryGuessInput),
    /**
     * When true, this subdatapoint should be revealed in a data access request.
     * When false, this field should be redacted
     */
    'access-request-visibility-enabled': t.boolean,
    /**
     * When true, this subdatapoint should be redacted during an erasure request.
     * There normally is a choice of enabling hard deletion or redaction at the
     * datapoint level, but if redaction is enabled, this column can be used
     * to define which fields should be redacted.
     */
    'erasure-request-redaction-enabled': t.boolean,
    /** Retention schedule type for this field */
    'retention-type': valuesOf(RetentionType),
    /** Retention period in days for stated period types */
    'retention-period': t.number,
    /** Attributes tagged to subdatapoint */
    attributes: t.array(AttributePreview),
  }),
]);

/** Type override */
export type FieldInput = t.TypeOf<typeof FieldInput>;

/**
 * Datapoints are the different types of data models that existing within your data silo.
 * If the data silo is a database, these would be your tables.
 * Note: These are currently called "datapoints" in the Transcend UI and documentation.
 *
 * @see https://docs.transcend.io/docs/the-data-map#datapoints
 */
export const DatapointInput = t.intersection([
  t.type({
    /** The unique key of the datapoint. For a database, this is the table name. */
    key: t.string,
  }),
  t.partial({
    /**
     * Usually only relevant for databases,
     * this field should include any schema information for a given datapoint.
     *
     * Examples:
     * - In postgres, it's possible to have multiple tables with the same name under
     * different schemas. e.g., "public", "test". So here you'd specify ["public"] or ["test"]
     * - In Snowflake, it's possible to have different databases with different schemas,
     * so you can specify ["ANALYTICS", "public"] to indicate that the datapoint belongs to
     * the "public" schema of the "ANALYTICS" database.
     */
    path: t.array(t.string),
    /** The display title of the enricher */
    title: t.string,
    /** Internal description for why the enricher is needed */
    description: t.string,
    /**
     * Configure the category of data that this datapoint should be grouped by in a data access request.
     *
     * @see https://docs.transcend.io/docs/privacy-requests/connecting-data-silos/saas-tools#configuring-an-integration
     */
    'data-collection-tag': t.string,
    /**
     * The SQL queries that should be run for that datapoint in a privacy request.
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/actions.ts
     */
    'privacy-action-queries': t.partial(applyEnum(RequestActionObjectResolver, () => t.string)),
    /**
     * The types of privacy actions that this datapoint can implement
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/actions.ts
     */
    'privacy-actions': t.array(valuesOf(RequestActionObjectResolver)),
    /**
     * Provide field-level metadata for this datapoint.
     * This is often the column metadata
     */
    fields: t.array(FieldInput),
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this datapoint
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this datapoint
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
  }),
]);

/** Type override */
export type DatapointInput = t.TypeOf<typeof DatapointInput>;

export const PromptAVendorEmailSettings = t.partial({
  /** The email address of the user to notify when a promptAPerson integration */
  'notify-email-address': t.string,
  /**
   * The frequency with which we should be sending emails for this data silo, in milliseconds.
   */
  'send-frequency': t.number,
  /**
   * The type of emails to send for this data silo, i.e. send an email for each DSR, across all open DSRs,
   * or per profile in a DSR.
   */
  'send-type': valuesOf(PromptAVendorEmailSendType),
  /**
   * Indicates whether prompt-a-vendor emails should include a list of identifiers
   * in addition to a link to the bulk processing UI.
   */
  'include-identifiers-attachment': t.boolean,
  /**
   * Indicates what kind of link to generate as part of the emails sent out for this Prompt-a-Vendor silo.
   */
  'completion-link-type': valuesOf(PromptAVendorEmailCompletionLinkType),
  /**
   * The frequency with which we should retry sending emails for this data silo, in milliseconds.
   * Needs to be a string because the number can be larger than the MAX_INT
   */
  'manual-work-retry-frequency': t.string,
});

/** Type override */
export type PromptAVendorEmailSettings = t.TypeOf<typeof PromptAVendorEmailSettings>;

/**
 * Input to define a business entity
 *
 * @see https://app.transcend.io/data-map/data-inventory/business-entities
 */
export const BusinessEntityInput = t.intersection([
  t.type({
    /** The title of the business entity */
    title: t.string,
  }),
  t.partial({
    /** Description of the business entity */
    description: t.string,
    /** Address of the business entity */
    address: t.string,
    /** Country of headquarters */
    headquarterCountry: IsoCountryCodeCodec,
    /** Subdivision of headquarters */
    headquarterSubDivision: IsoCountrySubdivisionCodeCodec,
    /** Data protection officer name for the business entity */
    dataProtectionOfficerName: t.string,
    /** Data protection officer email for the business entity */
    dataProtectionOfficerEmail: t.string,
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this data silo
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this data silo.
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
  }),
]);

/** Type override */
export type BusinessEntityInput = t.TypeOf<typeof BusinessEntityInput>;

/**
 * Input to define a processing activity
 *
 * @see https://app.transcend.io/data-map/data-inventory/processing-activities
 */
export const ProcessingActivityInput = t.intersection([
  t.type({
    /** The title of the processing activity */
    title: t.string,
  }),
  t.partial({
    /** Description of the processing activity */
    description: t.string,
    /** Security measure details */
    securityMeasureDetails: t.string,
    /**
     * Controllerships
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/datapoint.ts
     */
    controllerships: t.array(valuesOf(Controllership)),
    /** Storage regions */
    storageRegions: t.array(RegionInput),
    /** Transfer regions */
    transferRegions: t.array(RegionInput),
    /**
     * Retention type
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/datapoint.ts
     */
    retentionType: valuesOf(RetentionType),
    /** Retention period in days */
    retentionPeriod: t.number,
    /** Data protection impact assessment link */
    dataProtectionImpactAssessmentLink: t.string,
    /**
     * Data protection impact assessment status
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/processingActivity.ts.ts
     */
    dataProtectionImpactAssessmentStatus: valuesOf(DataProtectionImpactAssessmentStatus),
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
    /** Data silo titles */
    dataSiloTitles: t.array(t.string),
    /** Data subject types */
    dataSubjectTypes: t.array(t.string),
    /** Team names */
    teamNames: t.array(t.string),
    /** Owner emails */
    ownerEmails: t.array(t.string),
    /**
     * The purposes of processing for this processing activity
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/objects.ts
     */
    processingSubPurposes: t.array(ProcessingPurposePreviewInput),
    /**
     * The categories of personal data for this processing activity
     *
     * @see https://github.com/transcend-io/privacy-types/blob/main/src/objects.ts
     */
    dataSubCategories: t.array(DataCategoryPreviewInput),
    /** SaaS category titles */
    saaSCategories: t.array(t.string),
  }),
]);

/** Type override */
export type ProcessingActivityInput = t.TypeOf<typeof ProcessingActivityInput>;

/**
 * Software development kit inputs
 *
 * @see https://app.transcend.io/code-scanning/sdks
 */
export const SoftwareDevelopmentKitInput = t.intersection([
  t.type({
    /** Title of software development kit */
    name: t.string,
    /** Code package type */
    codePackageType: CodePackageTypeCodec,
  }),
  t.partial({
    /** Description of the SDK */
    description: t.string,
    /** Github repository */
    repositoryUrl: t.string,
    /** Integration name */
    catalogIntegrationName: t.string,
    /** Doc links */
    documentationLinks: t.array(t.string),
    /** Emails of owners */
    ownerEmails: t.array(t.string),
    /** Team names */
    teamNames: t.array(t.string),
  }),
]);

/** Type override */
export type SoftwareDevelopmentKitInput = t.TypeOf<typeof SoftwareDevelopmentKitInput>;

/**
 * SDK defined for a code package
 */
export const CodePackageSdk = t.intersection([
  t.type({
    /** Name of SDK */
    name: t.string,
  }),
  t.partial({
    /** Version of SDK */
    version: t.string,
    /** Indicate if dependency is a dev dependency */
    isDevDependency: t.boolean,
  }),
]);

/** Type override */
export type CodePackageSdk = t.TypeOf<typeof CodePackageSdk>;

/**
 * Input to define a code package
 *
 * @see https://app.transcend.io/code-scanning/code-packages
 */
export const CodePackageInput = t.intersection([
  t.type({
    /** The name of the package */
    name: t.string,
    /** Type of code package */
    type: CodePackageTypeCodec,
    /** Relative path to code package within the repository */
    relativePath: t.string,
    /** Name of repository that the code packages are being uploaded to */
    repositoryName: t.string,
  }),
  t.partial({
    /** Description of the code package */
    description: t.string,
    /** Software development kits in the repository */
    softwareDevelopmentKits: t.array(CodePackageSdk),
    /** Names of the teams that manage the code package */
    teamNames: t.array(t.string),
    /** Names of the owner emails that manage the code package */
    ownerEmails: t.array(t.string),
  }),
]);

/** Type override */
export type CodePackageInput = t.TypeOf<typeof CodePackageInput>;

/**
 * Input to define a repository
 *
 * @see https://app.transcend.io/code-scanning/repositories
 */
export const RepositoryInput = t.intersection([
  t.type({
    /** The name of the repo */
    name: t.string,
    /** URL of repository */
    url: t.string,
  }),
  t.partial({
    /** Description of the repository */
    description: t.string,
    /** Names of the teams that manage the repository */
    teamNames: t.array(t.string),
    /** Names of the owner emails that manage the repository */
    ownerEmails: t.array(t.string),
  }),
]);

/** Type override */
export type RepositoryInput = t.TypeOf<typeof RepositoryInput>;

/**
 * Input to define a data subject
 *
 * @see https://app.transcend.io/privacy-requests/settings
 */
export const DataSubjectInput = t.intersection([
  t.type({
    /** The type of the data subject */
    type: t.string,
  }),
  t.partial({
    /** Whether the data subject is active on the Privacy Center & DSR API */
    active: t.boolean,
    /** Subject class (used on create only; API cannot change this after creation) */
    subjectClass: DataSubjectClassCodec,
    /** The title of the data subject */
    title: t.string,
    /** Whether or not to default new requests made in the admin dashboard to silent mode */
    adminDashboardDefaultSilentMode: t.boolean,
    /**
     * Whether requests can be submitted on behalf of this data subject by an authorized agent.
     * Requires the Authorized Agents feature to be enabled for the organization.
     */
    supportsAuthorizedAgent: t.boolean,
    /** Enabled request actions for the data subject */
    actions: t.array(RequestActionCodec),
  }),
]);

/** Type override */
export type DataSubjectInput = t.TypeOf<typeof DataSubjectInput>;

/**
 * Input to define an action
 *
 * @see https://app.transcend.io/privacy-requests/settings
 */
export const ActionInput = t.intersection([
  t.type({
    /** The type of the data subject */
    type: RequestActionCodec,
  }),
  t.partial({
    /** Default locale title */
    title: t.string,
    /** Default locale description */
    description: t.string,
    /** File upload form fields on the privacy center */
    fileFormItems: t.array(
      t.intersection([
        t.type({
          internalName: t.string,
          label: t.string,
          isRequired: t.boolean,
          index: t.number,
        }),
        t.partial({
          info: t.string,
          acceptedMimeTypes: t.array(t.string),
          maxFileSize: t.string,
          maxFiles: t.number,
        }),
      ]),
    ),
    /** Whether or not to skip deletion phase when no data is found */
    skipSecondaryIfNoFiles: t.boolean,
    /** Whether to skip the downloadable step */
    skipDownloadableStep: t.boolean,
    /** Whether the request action requires review */
    requiresReview: t.boolean,
    /** The wait period for the action */
    waitingPeriod: t.number,
    /** The method in which the data subject's region is detected */
    regionDetectionMethod: valuesOf(RegionDetectionMethod),
    /** The list of regions to show in the form */
    regionList: t.array(IsoCountryOrSubdivisionCodeCodec),
    /** The list of regions NOT to show in the form */
    regionBlockList: t.array(IsoCountryOrSubdivisionCodeCodec),
  }),
]);

/** Type override */
export type ActionInput = t.TypeOf<typeof ActionInput>;

/**
 * Input to define an identifier
 *
 * @see https://app.transcend.io/privacy-requests/identifiers
 */
export const IdentifierInput = t.intersection([
  t.type({
    /** The name of the identifier */
    name: t.string,
    /** The type of the identifier */
    type: t.string,
  }),
  t.partial({
    /** Regular expression to verify the identifier */
    regex: t.string,
    /** The fixed set of options that an identifier can take on */
    selectOptions: t.array(t.string),
    /** Whether or not the identifier is shown in the privacy center form */
    privacyCenterVisibility: t.array(RequestActionCodec),
    /** The set of data subjects that this identifier is enabled for */
    dataSubjects: t.array(t.string),
    /** When true, the identifier is a required field on the privacy center form */
    isRequiredInForm: t.boolean,
    /** Placeholder message for identifier */
    placeholder: t.string,
    /** Display title for identifier */
    displayTitle: t.string,
    /** Display description for identifier */
    displayDescription: t.string,
    /** The display order for the identifier */
    displayOrder: t.number,
    /** Whether or not the identifier is unique on the preference store */
    isUniqueOnPreferenceStore: t.boolean,
    /** SQL priority for database-backed identifiers */
    sqlPriority: t.number,
    /** SQL variable name */
    'sql-variable': t.string,
    /** SQL lookup variable name */
    'sql-lookup-variable': t.string,
  }),
]);

/** Type override */
export type IdentifierInput = t.TypeOf<typeof IdentifierInput>;

/**
 * Input to define a data flow
 *
 * @see https://app.transcend.io/consent-manager/data-flows/approved
 */
export const DataFlowInput = t.intersection([
  t.type({
    /** Value of data flow */
    value: t.string,
    /** Type of data flow */
    type: DataFlowScopeCodec,
  }),
  t.partial({
    /** Description of data flow */
    description: t.string,
    /** The tracking purposes that are required to be opted in for this data flow */
    trackingPurposes: t.array(t.string),
    /**
     * Name of the consent service attached
     */
    service: t.string,
    /**
     * Status of the tracker (approved vs triage)
     */
    status: ConsentTrackerStatusCodec,
    /**
     * Whether the data flow is marked as junk. Junk rows are hidden from triage.
     * Pull only writes this field when it is true.
     */
    isJunk: t.boolean,
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this data silo
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this data silo.
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
  }),
]);

/** Type override */
export type DataFlowInput = t.TypeOf<typeof DataFlowInput>;

export const CookieInput = t.intersection([
  t.type({
    /** Name of data flow */
    name: t.string,
  }),
  t.partial({
    /** Whether or not the cookie is a regular expression */
    isRegex: t.boolean,
    /** Description of data flow */
    description: t.string,
    /** The tracking purposes that are required to be opted in for this data flow */
    trackingPurposes: t.array(t.string),
    /**
     * Name of the consent service attached
     */
    service: t.string,
    /**
     * Status of the tracker (approved vs triage)
     */
    status: ConsentTrackerStatusCodec,
    /**
     * Whether the cookie is marked as junk. Junk rows are hidden from triage.
     * Pull only writes this field when it is true.
     */
    isJunk: t.boolean,
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this data silo
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this data silo.
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
  }),
]);

/** Type override */
export type CookieInput = t.TypeOf<typeof CookieInput>;

/**
 * Input to define a consent site (a host that Airgap discovers or that you add manually)
 *
 * @see https://app.transcend.io/consent-manager/domains
 */
export const ConsentSiteInput = t.intersection([
  t.type({
    /** The host of the site (e.g. app.example.com) */
    host: t.string,
  }),
  t.partial({
    /** The eTLD+1 of the host (e.g. example.com). Inferred from the host when not provided. */
    site: t.string,
    /** Description of the site */
    description: t.string,
    /**
     * Whether the host is included in the Airgap metadata.
     * Pull only writes this field when it is true.
     */
    includeInMetadata: t.boolean,
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this site
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this site.
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
  }),
]);

/** Type override */
export type ConsentSiteInput = t.TypeOf<typeof ConsentSiteInput>;

/** A selector for an element on the page an auditor browser step acts on */
export const ElementSelector = t.union([
  t.type({
    /** An element by its text */
    text: t.string,
  }),
  t.type({
    /** A button by its name */
    buttonName: t.string,
  }),
  t.type({
    /** A link by its name */
    linkName: t.string,
  }),
  t.type({
    /** Any link on the page */
    randomLink: t.literal(true),
  }),
  t.type({
    /** An element by its label */
    label: t.string,
  }),
  t.type({
    /** An element by its placeholder text */
    placeholder: t.string,
  }),
  t.type({
    /** An element by its alt text */
    altText: t.string,
  }),
  t.type({
    /** An element by a CSS selector */
    selector: t.string,
  }),
]);

/** Type override */
export type ElementSelector = t.TypeOf<typeof ElementSelector>;

/** A single step the auditor browser performs on the page under test */
export const StepAction = t.union([
  t.type({
    /** Click an element */
    action: t.literal('click'),
    /** The element to click */
    element: ElementSelector,
  }),
  t.type({
    /** Type text into an element */
    action: t.literal('type'),
    /** The element to type into */
    element: ElementSelector,
    /** The text to type */
    text: t.string,
  }),
  t.type({
    /** Hover an element */
    action: t.literal('hover'),
    /** The element to hover */
    element: ElementSelector,
  }),
  t.type({
    /** Press a key */
    action: t.literal('key'),
    /** The key to press */
    type: t.union([t.literal('Up'), t.literal('Down'), t.literal('Enter')]),
  }),
  t.type({
    /** Navigate to a URL */
    action: t.literal('navigate'),
    /** The URL to navigate to */
    url: t.string,
  }),
  t.type({
    /** Scroll to a position on the page */
    action: t.literal('scroll'),
    /** Horizontal scroll offset in pixels */
    x: t.number,
    /** Vertical scroll offset in pixels */
    y: t.number,
  }),
  t.type({
    /** Scroll to a random position on the page */
    action: t.literal('scrollRandomly'),
  }),
  t.type({
    /** Wait before the next step */
    action: t.literal('sleep'),
    /** How long to wait in milliseconds */
    duration: t.number,
  }),
]);

/** Type override */
export type StepAction = t.TypeOf<typeof StepAction>;

/**
 * Pass or fail rules checked against a Web Auditor run's failing findings.
 * A run passes when it completes and none of these rules are violated.
 */
export const WebAuditorTestAssertions = t.partial({
  /**
   * Fail when any failing finding is more severe than this level.
   * A finding at exactly this severity still passes.
   */
  'max-severity': valuesOf(FindingSeverity, 'FindingSeverity'),
  /** Fail when any failing finding is in one of these finding classes */
  'forbidden-finding-classes': t.array(valuesOf(FindingClass, 'FindingClass')),
  /** Fail when the run has more failing findings than this count */
  'max-failed-findings': t.number,
});

/** Type override */
export type WebAuditorTestAssertions = t.TypeOf<typeof WebAuditorTestAssertions>;

/** How often a Web Auditor test syncs to a schedule on the server */
export const WebAuditorTestSchedule = t.intersection([
  t.type({
    /** How often to run, in whole days */
    'frequency-days': t.number,
  }),
  t.partial({
    /** ISO 8601 date and time of the first scheduled run. Defaults to now on push. */
    'start-at': t.string,
  }),
]);

/** Type override */
export type WebAuditorTestSchedule = t.TypeOf<typeof WebAuditorTestSchedule>;

/** Location preset injected before airgap.js loads */
export const WebAuditorTestLocation = t.union([
  t.literal('US-CA'),
  t.literal('IE'),
]);

/** Type override */
export type WebAuditorTestLocation = t.TypeOf<typeof WebAuditorTestLocation>;

/**
 * Input to define a Web Auditor test: one scan of a URL with pass or fail assertions.
 * An entry with a `schedule` block syncs to a Web Auditor schedule on push.
 * An entry without one only runs through `transcend auditor test`.
 */
export const WebAuditorTestInput = t.intersection([
  t.type({
    /** Unique title of the test. Push matches existing schedules by title. */
    title: t.string,
    /** The URL to scan */
    url: t.string,
  }),
  t.partial({
    /** Region to run the scan in. Defaults to the server default when omitted. */
    region: valuesOf(AuditorRegion, 'AuditorRegion'),
    /** Device viewport to emulate. Defaults to `Desktop Chrome HiDPI` on push and run. */
    'device-type': t.string,
    /** Browser color scheme. Defaults to `light` on push and run. */
    'color-scheme': valuesOf(AuditorColorScheme, 'AuditorColorScheme'),
    /** Whether to send the Global Privacy Control signal. Defaults to false on push and run. */
    'use-gpc': t.boolean,
    /**
     * Steps the browser performs on the page, in order.
     * Defaults to a short random scroll on push and run when omitted.
     */
    'browser-steps': t.array(StepAction),
    /** Sync this test to a server schedule. Omit to keep the test local to the file. */
    schedule: WebAuditorTestSchedule,
    /** Pass or fail rules checked after a run completes */
    assertions: WebAuditorTestAssertions,
    /**
     * When true, match the URL to a consent site and run inventory and site checks.
     * Requires a matching deployed consent site in the organization.
     */
    'consent-site-checks': t.boolean,
    /**
     * Location preset for the scan (US-CA or IE). Sets geo before airgap.js loads.
     * Implies the matching auditor region when `region` is omitted.
     */
    location: WebAuditorTestLocation,
  }),
]);

/** Type override */
export type WebAuditorTestInput = t.TypeOf<typeof WebAuditorTestInput>;

export const PartitionInput = t.intersection([
  t.type({
    /** Name of partition */
    name: t.string,
  }),
  t.partial({
    /** Value of partition, cannot be pushed, can only be pulled */
    partition: t.string,
  }),
]);

/** Type override */
export type PartitionInput = t.TypeOf<typeof PartitionInput>;

/** One privacy center branding asset in transcend.yml */
export const PrivacyCenterBrandingAssetInput = t.partial({
  /** Existing asset file id in the target org */
  id: t.string,
  /** Source URL to copy into the target org when `id` is absent */
  src: t.string,
  /** Alt text for the asset */
  alt: t.string,
});

/** Type override */
export type PrivacyCenterBrandingAssetInput = t.TypeOf<typeof PrivacyCenterBrandingAssetInput>;

/** Branding assets for the privacy center (use `src` when copying across orgs) */
export const PrivacyCenterBrandingAssetsInput = t.partial({
  logo: PrivacyCenterBrandingAssetInput,
  favicon: PrivacyCenterBrandingAssetInput,
  logoOnSolid: PrivacyCenterBrandingAssetInput,
  logoOnFooter: PrivacyCenterBrandingAssetInput,
  hero: PrivacyCenterBrandingAssetInput,
  widgetBg: PrivacyCenterBrandingAssetInput,
});

/** Type override */
export type PrivacyCenterBrandingAssetsInput = t.TypeOf<typeof PrivacyCenterBrandingAssetsInput>;

/**
 * Input to define a privacy center
 */
export const PrivacyCenterInput = t.partial({
  /** Whether or not the entire privacy center is enabled or disabled */
  isDisabled: t.boolean,
  /** Whether or not to show the privacy requests button */
  showPrivacyRequestButton: t.boolean,
  /** Whether or not to show the policies page */
  showPolicies: t.boolean,
  /** Whether or not to show the tracking technologies page */
  showTrackingTechnologies: t.boolean,
  /** Whether or not to show the cookies on the tracking technologies page */
  showCookies: t.boolean,
  /** Whether or not to show the data flows on the tracking technologies page */
  showDataFlows: t.boolean,
  /** Whether or not to show the consent manager opt out options on the tracking technologies page */
  showConsentManager: t.boolean,
  /** Whether or not to show the manage your privacy page */
  showManageYourPrivacy: t.boolean,
  /** Whether or not to show the marketing preferences page */
  showMarketingPreferences: t.boolean,
  /** What languages are supported for the privacy center */
  locales: t.array(LocaleCodec),
  /** The default locale for the privacy center */
  defaultLocale: LocaleCodec,
  /** Whether or not to prefer the browser default locale */
  preferBrowserDefaultLocale: t.boolean,
  /** The email addresses of the employees within your company that are the go-to individuals for managing this privacy center */
  supportEmail: t.string,
  /** The email addresses of the employees within your company that are the go-to individuals for managing this privacy center */
  replyToEmail: t.string,
  /** Whether or not to send emails from a no reply email */
  useNoReplyEmailAddress: t.boolean,
  /** Whether or not to use a custom email domain */
  useCustomEmailDomain: t.boolean,
  /** Whether or not to transcend access requests from JSON to CSV */
  transformAccessReportJsonToCsv: t.boolean,
  /** Prefix for outbound privacy center emails */
  emailPrefix: t.string,
  /** Whether to show cookie max age on the tracking technologies page */
  showCookieMaxAge: t.boolean,
  /** Whether to allow filtering trackers by site on the tracking technologies page */
  allowTrackingTechnologiesSiteFilter: t.boolean,
  /** Whether end users may change consent partition on the privacy center */
  allowPartitionChange: t.boolean,
  /** Whether to show consent partition controls on the privacy center */
  showPartition: t.boolean,
  /** Branding assets for the privacy center (use `src` when copying across orgs) */
  assets: PrivacyCenterBrandingAssetsInput,
  /**
   * Privacy Center "home" / back-to-site link URL shown in the privacy center
   * header
   */
  home: t.string,
  /** Whether the side menu is expanded by default on the privacy center */
  expandSideMenuByDefault: t.boolean,
  /**
   * Whether custom fields are required when submitting privacy requests from
   * the privacy center workflows UI
   */
  workflowsCustomFieldsRequired: t.boolean,
  /**
   * Child organization URIs (or IDs) to display on a unified multi-brand
   * privacy center. Resolved to organization IDs on push.
   */
  displayedChildOrganizationUris: t.array(t.string),
  /** Footer layout for privacy center footer links */
  footerLayout: valuesOf(PrivacyCenterFooterLayout),
  /**
   * Footer links displayed on the privacy center. Matched by title on push;
   * links omitted from this list are deleted.
   */
  footerLinks: t.array(
    t.intersection([
      t.type({
        /** Link title (default locale) */
        title: t.string,
      }),
      t.partial({
        /** Link URL (default locale); optional for icon-only links */
        url: t.string,
        /**
         * When true with an icon set, render as icon-only (title is used for
         * accessibility). When false with an icon set, render icon beside the
         * visible label.
         */
        iconOnly: t.boolean,
      }),
    ]),
  ),
  /** The theme object of colors to display on the privacy center */
  theme: t.partial({
    /** The theme colors */
    colors: t.partial(applyEnum(ConfigurableColorPaletteColor, () => t.string)),
    /** Styles to apply to components */
    componentStyles: PrivacyCenterComponentStyles,
    /** Override styles */
    textStyles: PrivacyCenterTextStyles,
  }),
});

/** Type override */
export type PrivacyCenterInput = t.TypeOf<typeof PrivacyCenterInput>;

/**
 * Input to define a policy
 */
export const PolicyInput = t.intersection([
  t.type({
    /** The title of the policy */
    title: t.string,
  }),
  t.partial({
    /**
     * Policy type. On create, defaults from title
     * (Privacy Policy / Cookie Policy / CUSTOM).
     */
    type: valuesOf(PolicyType),
    /** Effective date of policy */
    effectiveOn: t.string,
    /** Whether or not to disable the effective date */
    disableEffectiveOn: t.boolean,
    /** Content of the policy */
    content: t.string,
    /** The languages for which the policy is disabled for */
    disabledLocales: t.array(LocaleCodec),
  }),
]);

/** Type override */
export type PolicyInput = t.TypeOf<typeof PolicyInput>;

/**
 * Input to define an internationalized message defined in Transcend
 */
export const IntlMessageInput = t.intersection([
  t.type({
    /** The ID of the message */
    id: t.string,
  }),
  t.partial({
    /** The hard-coded ID that the message refers to in the Privacy Center or Consent Manager UI, null if message is dynamic */
    targetReactIntlId: t.string,
    /** The description of the message */
    description: t.string,
    /** The type of the message, such as `DATA_COLLECTION_TITLE` */
    type: t.string,
    /** The default message to use */
    defaultMessage: t.string,
    /** The translations */
    translations: t.partial(applyEnum(LOCALE_KEY, () => t.string)),
  }),
]);

/** Type override */
export type IntlMessageInput = t.TypeOf<typeof IntlMessageInput>;

/**
 * A set of deletion dependencies, either global (when `workflow` is omitted)
 * or scoped to a single DSR workflow.
 *
 * An empty `titles` list scoped to a workflow is an explicit override, meaning
 * that workflow runs the data silo with no dependencies at all.
 */
export const DeletionDependency = t.intersection([
  t.type({
    /**
     * The titles of the data silos that must be deleted from first. This list can contain
     * other internal systems defined in this file, as well as any of the SaaS tools connected
     * in your Transcend instance.
     */
    titles: t.array(t.string),
  }),
  t.partial({
    /**
     * The internal name of the DSR workflow that these dependencies override the global
     * configuration for. Omit to declare the global configuration.
     */
    workflow: t.string,
  }),
]);

/** Type override */
export type DeletionDependency = t.TypeOf<typeof DeletionDependency>;

/**
 * Removes a workflow's deletion dependency override so that the workflow falls back
 * to the global configuration.
 */
export const DeletionDependencyReset = t.type({
  /** The internal name of the DSR workflow to remove the override from */
  workflow: t.string,
  /** Must be `true`; declares that the override should be removed */
  'reset-to-global': t.literal(true),
});

/** Type override */
export type DeletionDependencyReset = t.TypeOf<typeof DeletionDependencyReset>;

/**
 * A single object entry in a data silo's `deletion-dependencies` list.
 * Global dependencies are written as `{ titles: [...] }`; per-workflow overrides
 * include a `workflow` key.
 */
export const DeletionDependencyInput = t.union([DeletionDependency, DeletionDependencyReset]);

/** Type override */
export type DeletionDependencyInput = t.TypeOf<typeof DeletionDependencyInput>;

/**
 * The `deletion-dependencies` field for a data silo.
 *
 * Prefer a list of objects: `{ titles: [...] }` for the global configuration and
 * `{ workflow, titles }` or `{ workflow, reset-to-global: true }` for each override.
 * A bare list of titles is still accepted for global-only configuration. Mixing
 * titles and objects in the same list is not allowed.
 */
export const DeletionDependencies = t.union([t.array(t.string), t.array(DeletionDependencyInput)]);

/** Type override */
export type DeletionDependencies = t.TypeOf<typeof DeletionDependencies>;

/**
 * Input to define a data silo
 *
 * Define the data silos in your data map. A data silo can be a database,
 * or a web service that may use a collection of different data stores under the hood.
 *
 * @see https://docs.transcend.io/docs/the-data-map#data-silos
 */
export const DataSiloInput = t.intersection([
  t.type({
    /** The display title of the data silo */
    title: t.string,
    /**
     * The type of integration. Common internal system types:
     * server | database | cron  | promptAPerson
     */
    integrationName: t.string,
  }),
  t.partial({
    /** For prompt a person or database integrations, the underlying integration name */
    'outer-type': t.string,
    /** A description for that data silo */
    description: t.string,
    /** The webhook URL to notify for data privacy requests */
    url: t.string,
    /** The title of the API key that will be used to respond to privacy requests */
    'api-key-title': t.string,
    /**
     * The ID of the configured Sombra instance that processes privacy requests for this data silo.
     * Useful for multi-Sombra organizations. Pull/push via `transcend inventory pull` / `push`.
     */
    'sombra-id': t.string,
    /** Custom headers to include in outbound webhook */
    headers: t.array(WebhookHeader),
    /**
     * Specify which data subjects may have personally-identifiable-information (PII) within this system
     * This field can be omitted, and the default assumption will be that the system may potentially
     * contain PII for any potential data subject type.
     */
    'data-subjects': t.array(t.string),
    /**
     * When this data silo implements a privacy request, these are the identifiers
     * that should be looked up within this system.
     */
    'identity-keys': t.array(t.string),
    /**
     * When a data erasure request is being performed, this data silo should not be deleted from
     * until all of the following data silos were deleted first. This list can contain other internal
     * systems defined in this file, as well as any of the SaaS tools connected in your Transcend instance.
     *
     * Prefer a list of objects: `{ titles: [...] }` for the global configuration and
     * `{ workflow, titles }` (or `{ workflow, reset-to-global: true }`) for each override.
     * A bare list of titles is still accepted for global-only configuration. Workflows that
     * are not listed keep whatever configuration they already have.
     */
    'deletion-dependencies': DeletionDependencies,
    /**
     * The email addresses of the employees within your company that are the go-to individuals
     * for managing this data silo
     */
    owners: t.array(t.string),
    /**
     * The names of teams within your Transcend instance that should be responsible
     * for managing this data silo.
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
    /**
     * Specify this flag if the data silo is under development and should not be included
     * in production privacy request workflows. Will still sync metadata to app.transcend.io.
     */
    disabled: t.boolean,
    /**
     * Datapoints defined within this data silo, see comment of `DatapointInput`
     * for further details.
     */
    datapoints: t.array(DatapointInput),
    /**
     * Configure email notification settings for privacy requests
     */
    'email-settings': PromptAVendorEmailSettings,
    /** Country of data silo hosting */
    country: IsoCountryCodeCodec,
    /** Sub-division of data silo hosting */
    countrySubDivision: IsoCountrySubdivisionCodeCodec,
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
    /**
     * The business entities associated with this data silo
     */
    businessEntityTitles: t.array(t.string),
    /** Title of the vendor linked to this data silo in the inventory */
    'vendor-title': t.string,
    /** Primary contact name for this data silo or its vendor */
    contactName: t.string,
    /** Primary contact email for DPA or operational questions */
    contactEmail: t.string,
    /** Public website for the vendor or system */
    websiteUrl: t.string,
    /** Free-form notes about the data silo */
    notes: t.string,
    /** Description of how long data is retained in this system */
    dataRetentionNote: t.string,
    /** Internal documentation for how DSRs are processed in this silo */
    dsrProcessingDocumentation: t.string,
    /** URL to the signed or online data processing agreement */
    dataProcessingAgreementLink: t.string,
    /** Status of the data processing agreement */
    dataProcessingAgreementStatus: DataProcessingAgreementStatusCodec,
    /** Webhook URL for DSR notifications (distinct from integration webhook `url`) */
    notifyWebhookUrl: t.string,
    /** When true, new DSR work is paused for this data silo */
    isPausedForDsrs: t.boolean,
    /** When true, skip secondary actions when a DSR has no files to process */
    skipSecondaryIfNoFiles: t.boolean,
    /** Earliest time of day (HH:mm) when DSR processing may start */
    allowDsrProcessingStartTime: t.string,
    /** Latest time of day (HH:mm) when DSR processing may end */
    allowDsrProcessingEndTime: t.string,
    /** Connection strategy for custom integrations */
    customSiloConnectionStrategy: CustomSiloConnectionStrategyCodec,
    /** Consent Manager recommendation for connecting this silo */
    recommendedForConsent: ConsentManagerConnectionStatusCodec,
    /** Privacy request automation recommendation for connecting this silo */
    recommendedForPrivacy: PrivacyRequestConnectionStatusCodec,
    /** Whether this silo is believed to store personal data */
    hasPersonalData: HasPersonalDataStatusCodec,
  }),
]);

/** Type override */
export type DataSiloInput = t.TypeOf<typeof DataSiloInput>;

export const ActionItemCollectionInput = t.intersection([
  t.type({
    /** The display title of the enricher */
    title: t.string,
    /** Locations where collection is shown */
    productLine: valuesOf(TranscendProduct),
  }),
  t.partial({
    /** Description of collection */
    description: t.string,
    /** Whether hidden */
    hidden: t.boolean,
  }),
]);

/** Type override */
export type ActionItemCollectionInput = t.TypeOf<typeof ActionItemCollectionInput>;

/**
 * Input to define an action item
 */
export const ActionItemInput = t.intersection([
  t.type({
    /** The display title of the enricher */
    title: t.string,
    /** Action item type */
    type: valuesOf(ActionItemCode),
    /** The titles of the collections that the action item is grouped within */
    collections: t.array(t.string),
  }),
  t.partial({
    /** Priority of the action item */
    priority: valuesOf(ActionItemPriorityOverride),
    /** Customer experience action item key */
    customerExperienceActionItemId: t.string,
    /** Due date of the action item */
    dueDate: t.string,
    /** Whether action item has been resolved */
    resolved: t.boolean,
    /** Notes */
    notes: t.string,
    /** Links to action items */
    link: t.string,
    /**
     * The email addresses of the employees assigned to the action item
     */
    users: t.array(t.string),
    /**
     * The names of teams assigned to the action item
     *
     * @see https://docs.transcend.io/docs/security/access-control#teams
     * for more information about how to create and manage teams
     */
    teams: t.array(t.string),
    /**
     * Attribute value and its corresponding attribute key
     */
    attributes: t.array(AttributePreview),
  }),
]);

/** Type override */
export type ActionItemInput = t.TypeOf<typeof ActionItemInput>;

export const AssessmentRuleInput = t.intersection([
  t.type({
    /** The reference id of the question whose answer is compared by this rule */
    'depends-on-question-reference-id': t.string,
    /** The operator to use when comparing the question answer to the operands */
    'comparison-operator': ComparisonOperatorCodec,
  }),
  t.partial({
    /** The values to compare the question answer to */
    'comparison-operands': t.array(t.string),
  }),
]);

/** Type override */
export type AssessmentRuleInput = t.TypeOf<typeof AssessmentRuleInput>;

export interface AssessmentNestedRuleInput {
  /** The operator to use when comparing the nested rules */
  'logic-operator': LogicOperator;
  /** The rules to evaluate and be compared with to other using the LogicOperator */
  rules?: AssessmentRuleInput[];
  /** The nested rules to add one more level of nesting to the rules. They are also compared to each other. */
  'nested-rules'?: AssessmentNestedRuleInput[];
}

export const AssessmentNestedRuleInput: t.RecursiveType<t.Type<AssessmentNestedRuleInput>> =
  t.recursion('AssessmentNestedRuleInput', (self) =>
    t.intersection([
      t.type({
        /** The operator to use when comparing the nested rules */
        'logic-operator': valuesOf(LogicOperator),
      }),
      t.partial({
        /** The rules to evaluate and be compared with to other using the LogicOperator */
        rules: t.array(AssessmentRuleInput),
        /** The nested rules to add one more level of nesting to the rules. They are also compared to each other. */
        'nested-rules': t.array(self),
      }),
    ]),
  );

export const AssessmentDisplayLogicInput = t.intersection([
  t.type({
    /** The display logic type */
    action: valuesOf(AssessmentsDisplayLogicAction),
  }),
  t.partial({
    /** The rule to evaluate */
    rule: AssessmentRuleInput,
    /** The nested rule to evaluate */
    'nested-rule': AssessmentNestedRuleInput,
  }),
]);

/** Type override */
export type AssessmentDisplayLogicInput = t.TypeOf<typeof AssessmentDisplayLogicInput>;

export const RiskAssignmentInput = t.partial({
  /** The risk level to assign to the question */
  'risk-level': t.string,
  /** The risk matrix column to assign to a question. */
  'risk-matrix-column': t.string,
  /** The risk matrix row to assign to a question. */
  'risk-matrix-row': t.string,
});

/** Type override */
export type RiskAssignmentInput = t.TypeOf<typeof RiskAssignmentInput>;

export const RiskLogicInput = t.intersection([
  t.type({
    /** The values to compare */
    'comparison-operands': t.array(t.string),
    /** The operator */
    'comparison-operator': ComparisonOperatorCodec,
  }),
  t.partial({
    /** The risk level to assign to the question */
    'risk-level': t.string,
    /** The risk matrix column to assign to a question. */
    'risk-matrix-column': t.string,
    /** The risk matrix row to assign to a question. */
    'risk-matrix-row': t.string,
  }),
]);

/** Type override */
export type RiskLogicInput = t.TypeOf<typeof RiskLogicInput>;

export const AssessmentAnswerOptionInput = t.type({
  /** Value of answer */
  value: t.string,
});

/** Type override */
export type AssessmentAnswerOptionInput = t.TypeOf<typeof AssessmentAnswerOptionInput>;

export const AssessmentSectionQuestionInput = t.intersection([
  t.type({
    /** The title of the assessment section question */
    title: t.string,
    /** The question type */
    type: valuesOf(AssessmentQuestionType),
  }),
  t.partial({
    /** The sub-type of the assessment question */
    'sub-type': valuesOf(AssessmentQuestionSubType),
    /** The question placeholder */
    placeholder: t.string,
    /** The question description */
    description: t.string,
    /** Whether an answer is required */
    'is-required': t.boolean,
    /** Used to identify the question within a form or template so it can be referenced in conditional logic. */
    'reference-id': t.string,
    /** Display logic for the question */
    'display-logic': AssessmentDisplayLogicInput,
    /** Risk logic for the question */
    'risk-logic': t.array(RiskLogicInput),
    /** Risk category titles for the question */
    'risk-categories': t.array(t.string),
    /** Risk framework titles for the question */
    'risk-framework': t.string,
    /** Answer options for the question */
    'answer-options': t.array(AssessmentAnswerOptionInput),
    /** The selected answers to the assessments */
    'selected-answers': t.array(t.string),
    /** Allowed MIME types for the question */
    'allowed-mime-types': t.array(t.string),
    /** Allow selecting other options */
    'allow-select-other': t.boolean,
    /** Sync model for the question */
    'sync-model': valuesOf(AssessmentSyncModel),
    /** Sync column for the question */
    'sync-column': valuesOf(AssessmentSyncColumn),
    /** Attribute key / custom field name for the question */
    'attribute-key': t.string,
    /** Require risk evaluation for the question */
    'require-risk-evaluation': t.boolean,
    /** Require risk matrix evaluation for the question */
    'require-risk-matrix-evaluation': t.boolean,
  }),
]);

/** Type override */
export type AssessmentSectionQuestionInput = t.TypeOf<typeof AssessmentSectionQuestionInput>;

export const AssessmentSectionInput = t.intersection([
  t.type({
    /** The title of the assessment section */
    title: t.string,
    /** The questions in the assessment section */
    questions: t.array(AssessmentSectionQuestionInput),
  }),
  t.partial({
    /** Email address of those assigned */
    assignees: t.array(t.string),
    /** Email address of those externally assigned */
    'external-assignees': t.array(t.string),
    /** Status of section */
    status: t.string,
    /** Whether assessment is reviewed */
    'is-reviewed': t.boolean,
  }),
]);

/** Type override */
export type AssessmentSectionInput = t.TypeOf<typeof AssessmentSectionInput>;

export const AssessmentRetentionScheduleInput = t.type({
  /** The retention schedule type */
  type: valuesOf(RetentionScheduleType),
  /** The duration of the retention schedule in days */
  'duration-days': t.number,
  /** The operation to perform on the retention schedule */
  operand: valuesOf(RetentionScheduleOperation),
});

/** Type override */
export type AssessmentRetentionScheduleInput = t.TypeOf<typeof AssessmentRetentionScheduleInput>;

export const AssessmentTemplateInput = t.intersection([
  t.type({
    /** The title of the assessment template */
    title: t.string,
  }),
  t.partial({
    /** The Assessment sections under this assessment template */
    sections: t.array(AssessmentSectionInput),
    /** Description of assessment template */
    description: t.string,
    /** The status of the assessment */
    status: valuesOf(AssessmentFormTemplateStatus),
    /** The source of the assessment */
    source: valuesOf(AssessmentFormTemplateSource),
    /** The email of the user that created the assessment */
    creator: t.string,
    /** Whether the template is in a locked status */
    locked: t.boolean,
    /** ID of parent template this was cloned from */
    'parent-id': t.string,
    /** Whether the template is archived */
    archived: t.boolean,
    /** The date that the assessment was created */
    'created-at': t.string,
    /** The names of the custom fields associated to this assessment template */
    'attribute-keys': t.array(t.string),
    /** The retention schedule configuration */
    'retention-schedule': AssessmentRetentionScheduleInput,
    /** The titles of the email templates used in the assessment template */
    templates: t.array(t.string),
  }),
]);

/** Type override */
export type AssessmentTemplateInput = t.TypeOf<typeof AssessmentTemplateInput>;

export const AssessmentResourceInput = t.type({
  /** The title of the resource */
  title: t.string,
  /** The type of the resource */
  type: AttributeSupportedResourceTypeCodec,
});

/** Type override */
export type AssessmentResourceInput = t.TypeOf<typeof AssessmentResourceInput>;

export const AssessmentInput = t.intersection([
  t.type({
    /** The title of the assessment */
    title: t.string,
    /** The title of the assessment group */
    group: t.string,
  }),
  t.partial({
    /** The assessment sections */
    sections: t.array(AssessmentSectionInput),
    /** The email of the user that created the assessment */
    creator: t.string,
    /** The description of the assessment */
    description: t.string,
    /** The status of the assessment */
    status: valuesOf(AssessmentFormStatus),
    /** The emails of the transcend users assigned to the assessment */
    assignees: t.array(t.string),
    /** The emails of the external emails assigned to the assessment */
    'external-assignees': t.array(t.string),
    /** The emails of the assessment reviewers */
    reviewers: t.array(t.string),
    /** Whether the assessment is in a locked status */
    locked: t.boolean,
    /** Whether the assessment is archived */
    archived: t.boolean,
    /** Whether the form is created by an external user */
    external: t.boolean,
    /**
     * Whether the form title is an internal label only, and the group title should be used in communications with assignees
     */
    'title-is-internal': t.boolean,
    /** The date that the assessment is due */
    'due-date': t.string,
    /** The date that the assessment was created */
    'created-at': t.string,
    /** The date that the assessment was assigned at */
    'assigned-at': t.string,
    /** The date that the assessment was submitted at */
    'submitted-at': t.string,
    /** The date that the assessment was approved at */
    'approved-at': t.string,
    /** The date that the assessment was rejected at */
    'rejected-at': t.string,
    /** The linked data inventory resources */
    resources: t.array(AssessmentResourceInput),
    /** The linked data inventory synced rows */
    rows: t.array(AssessmentResourceInput),
    /** The assessment retention schedule */
    'retention-schedule': AssessmentRetentionScheduleInput,
    /** The assessment custom fields */
    attributes: t.array(AttributePreview),
  }),
]);

/** Type override */
export type AssessmentInput = t.TypeOf<typeof AssessmentInput>;

export const ConsentPreferenceTopicOptionValue = t.type({
  /** Title of option value */
  title: t.string,
  /** API slug */
  slug: t.string,
});

/** Type override */
export type ConsentPreferenceTopicOptionValue = t.TypeOf<typeof ConsentPreferenceTopicOptionValue>;

export const ConsentPreferenceTopic = t.intersection([
  t.type({
    /** The type of the preference topic */
    type: valuesOf(PreferenceTopicType),
    /** The title of the preference topic */
    title: t.string,
    /** The description of the preference topic */
    description: t.string,
    /** API slug for the preference topic (PascalCase; alphabetical letters only) */
    slug: t.string,
  }),
  t.partial({
    /** Hex color for the preference topic (pull-only; not writable via CLI push today) */
    color: t.string,
    /** Default value */
    'default-configuration': t.string,
    /** Whether the preference topic is shown in privacy center */
    'show-in-privacy-center': t.boolean,
    /** The options when type is single or multi select */
    options: t.array(ConsentPreferenceTopicOptionValue),
  }),
]);

/** Type override */
export type ConsentPreferenceTopic = t.TypeOf<typeof ConsentPreferenceTopic>;

export const ConsentPurpose = t.intersection([
  t.type({
    /** Consent purpose slug */
    trackingType: t.string,
    /** The title of the tracking purpose that appears in Consent Management and Privacy Center UIs  */
    title: t.string,
    /** The display name of this tracking purpose */
    name: t.string,
  }),
  t.partial({
    /** Description of purpose */
    description: t.string,
    /** Whether purpose is active */
    'is-active': t.boolean,
    /** Whether purpose is configurable */
    configurable: t.boolean,
    /** Display order of purpose for privacy center */
    'display-order': t.number,
    /** Whether purpose is shown in privacy center */
    'show-in-privacy-center': t.boolean,
    /** Whether purpose is show in consent manger */
    'show-in-consent-manager': t.boolean,
    /** The preference topics configured for the purpose */
    'preference-topics': t.array(ConsentPreferenceTopic),
    /** Authentication level for purpose on privacy center */
    'auth-level': valuesOf(PreferenceStoreAuthLevel),
    /** Opt out signals that should instantly opt out of this purpose */
    'opt-out-signals': t.array(valuesOf(UserPrivacySignalEnum)),
    /** Default consent value */
    'default-consent': valuesOf(DefaultConsentOption),
  }),
]);

/** Type override */
export type ConsentPurpose = t.TypeOf<typeof ConsentPurpose>;

/**
 * Input for a purpose associated with a preference workflow config
 */
export const PreferenceWorkflowConfigPurposeInput = t.type({
  /** The tracking type slug of the purpose */
  'tracking-type': t.string,
  /** The matching consent state for the purpose */
  'matching-state': t.boolean,
});

/** Type override */
export type PreferenceWorkflowConfigPurposeInput = t.TypeOf<
  typeof PreferenceWorkflowConfigPurposeInput
>;

/**
 * Input to define a preference workflow config.
 * Purposes are the source of truth; triggerCondition is derived on push
 * (same as Workflows → Preference Workflows in the admin dashboard).
 *
 * Exactly one mode per config:
 * - Legacy: action-type (+ optional data-silo-titles), no workflow-title
 * - V2: workflow-title (DSR workflow display title), no action-type / data-silo-titles
 */
export const PreferenceWorkflowConfigInput = t.intersection([
  t.type({
    /** The name of the preference workflow config */
    name: t.string,
    /**
     * Purposes and their matching consent states.
     * Used to derive triggerCondition as `{ And: [{ [tracking-type]: matching-state }, ...] }`.
     */
    purposes: t.array(PreferenceWorkflowConfigPurposeInput),
  }),
  t.partial({
    /**
     * DSR workflow display title (internalName when set, else external title).
     * Workflows V2 mode — mutually exclusive with action-type / data-silo-titles.
     */
    'workflow-title': t.string,
    /** The action type (e.g. ERASURE, ACCESS). Legacy mode; required when creating without workflow-title. */
    'action-type': RequestActionCodec,
    /** The data subject type slug (e.g. customer) */
    'data-subject-type': t.string,
    /** Whether the config runs silently */
    'is-silent': t.boolean,
    /** Whether unauthenticated requests are allowed */
    'allow-unauthenticated': t.boolean,
    /** Whether the config is active */
    'is-active': t.boolean,
    /** Titles of data silos associated with this config (legacy mode only) */
    'data-silo-titles': t.array(t.string),
  }),
]);

/** Type override */
export type PreferenceWorkflowConfigInput = t.TypeOf<typeof PreferenceWorkflowConfigInput>;

/**
 * Input to define a workflow config. Push matches using a cascading key
 * (internal-name → title → action-type → data-subject-type → region-list) and
 * creates the workflow when no match exists (DSR only).
 */
export const WorkflowConfigInput = t.intersection([
  t.type({
    /** User-facing title */
    title: t.string,
    /** Request action type */
    'action-type': RequestActionCodec,
  }),
  t.partial({
    /**
     * Internal name of the workflow config. When provided, used as the first
     * match key on push.
     */
    'internal-name': t.string,
    /** Subtitle */
    subtitle: t.string,
    /** Description */
    description: t.string,
    /** Data subject type */
    'data-subject-type': t.string,
    /** Visibility tier */
    visibility: valuesOf(WorkflowConfigVisibility),
    /** Workflow config type (read-only on pull; included for reference) */
    type: valuesOf(WorkflowConfigType),
    /** Whether to collect the data subject's region during intake */
    'collect-data-subject-regions': valuesOf(CollectDataSubjectRegions),
    /** Region allow list */
    'region-list': t.array(IsoCountryOrSubdivisionCodeCodec),
    /** Per-region request expiry times */
    'expiry-time': t.array(
      t.type({
        /** Region code (or 'default') */
        region: DefaultIsoCountryOrSubdivisionCodeCodec,
        /** Expiry time in days */
        value: t.number,
      }),
    ),
    /** Attribute key (custom field) names to associate with the workflow */
    'attribute-keys': t.array(t.string),
    /** Data silos associated with this DSR workflow */
    'data-silo-titles': t.array(t.string),
    /** Preflight checks wired into this workflow */
    'preflight-titles': t.array(t.string),
    /** Identifier names shown on the workflow intake form */
    'input-identifiers': t.array(t.string),
  }),
]);

/** Type override */
export type WorkflowConfigInput = t.TypeOf<typeof WorkflowConfigInput>;

/**
 * Input to define a silo discovery results
 *
 * @see https://docs.transcend.io/docs/silo-discovery
 */
export const SiloDiscoveryResultInput = t.intersection([
  t.type({
    /** The unique identifier for the resource */
    resourceId: t.string,
    /** The plugin that found this results */
    plugin: t.string, // Assuming Plugin is a string, replace with appropriate type if necessary
    /** The suggested catalog for this results */
    suggestedCatalog: t.string,
    /** The likelihood that data is sensitive for this results */
    containsSensitiveData: t.string,
    /** The status of silo discovery triage */
    status: t.string,
  }),
  t.partial({
    /** The ISO country code for the AWS Region if applicable */
    country: IsoCountryCodeCodec,
    /** The ISO country subdivision code for the AWS Region if applicable */
    countrySubDivision: IsoCountrySubdivisionCodeCodec,
    /** The plaintext that we will pass into results */
    plaintextContext: t.string,
    /** The custom title of the data silo results */
    title: t.union([t.string, t.null]),
  }),
]);

/** Type override */
export type SiloDiscoveryResultInput = t.TypeOf<typeof SiloDiscoveryResultInput>;

export const TranscendInput = t.partial({
  /**
   * Action items
   */
  'action-items': t.array(ActionItemInput),
  /**
   * Action item collections
   */
  'action-item-collections': t.array(ActionItemCollectionInput),
  /**
   * API key definitions
   */
  'api-keys': t.array(ApiKeyInput),
  /** Team definitions */
  teams: t.array(TeamInput),
  /**
   * Email template definitions
   */
  templates: t.array(TemplateInput),
  /**
   * Preflight check definitions
   */
  preflights: t.array(PreflightInput),
  /**
   * @deprecated Use `preflights` instead. Kept for legacy transcend.yml support.
   */
  enrichers: t.array(PreflightInput),
  /**
   * Attribute definitions
   */
  attributes: t.array(AttributeInput),
  /**
   * Business entity definitions
   */
  'business-entities': t.array(BusinessEntityInput),
  /**
   * Vendor definitions
   */
  vendors: t.array(VendorInput),
  /**
   * Data categories definitions
   */
  'data-categories': t.array(DataCategoryInput),
  /**
   * Vendor definitions
   */
  'processing-purposes': t.array(ProcessingPurposeInput),
  /**
   * Data subject definitions
   */
  'data-subjects': t.array(DataSubjectInput),
  /**
   * Action definitions
   */
  actions: t.array(ActionInput),
  /**
   * Identifier definitions
   */
  identifiers: t.array(IdentifierInput),
  /**
   * Data silo definitions
   */
  'data-silos': t.array(DataSiloInput),
  /**
   * Data flow definitions
   */
  'data-flows': t.array(DataFlowInput),
  /**
   * Cookie definitions
   */
  cookies: t.array(CookieInput),
  /**
   * Consent site definitions (hosts that Airgap discovers, with owners and teams)
   */
  'consent-sites': t.array(ConsentSiteInput),
  /**
   * Web Auditor test definitions (URL scans with pass or fail assertions)
   */
  'web-auditor-tests': t.array(WebAuditorTestInput),
  /**
   * Consent manager definition
   */
  'consent-manager': ConsentManagerInput,
  /**
   * The privacy center configuration
   */
  'privacy-center': PrivacyCenterInput,
  /**
   * The policies configuration
   */
  policies: t.array(PolicyInput),
  /**
   * The internationalized messages configuration
   */
  messages: t.array(IntlMessageInput),
  /** The full list of consent manager partitions (e.g. dev vs staging vs prod) */
  partitions: t.array(PartitionInput),
  /**
   * The full list of assessment templates
   */
  'assessment-templates': t.array(AssessmentTemplateInput),
  /**
   * The full list of assessment results
   */
  assessments: t.array(AssessmentInput),
  /**
   * Processing activity definitions
   */
  'processing-activities': t.array(ProcessingActivityInput),
  /**
   * Consent and preference management purposes
   */
  purposes: t.array(ConsentPurpose),
  /**
   * The full list of silo discovery results
   */
  'system-discovery': t.array(SiloDiscoveryResultInput),
  /**
   * Preference workflow config definitions (Workflows → Preference Workflows)
   */
  'preference-workflow-configs': t.array(PreferenceWorkflowConfigInput),
  /**
   * DSR workflow config settings (create or update via cascading match key)
   */
  'workflow-configs': t.array(WorkflowConfigInput),
  /**
   * Preference management options for multi and single selects
   */
  'preference-options': t.array(ConsentPreferenceTopicOptionValue),
});

/** Type override */
export type TranscendInput = t.TypeOf<typeof TranscendInput>;

/**
 * Fold legacy `enrichers` into `preflights` and drop the deprecated key.
 *
 * @param input - Parsed transcend.yml contents
 * @returns Input with only the canonical `preflights` key
 */
export function normalizeTranscendInput(input: TranscendInput): TranscendInput {
  const { enrichers, preflights, ...rest } = input;
  if (enrichers === undefined && preflights === undefined) {
    return input;
  }
  return {
    ...rest,
    preflights: [...(preflights ?? []), ...(enrichers ?? [])],
  };
}

/**
 * The output of `tr-generate-api-keys` that can be provided to `tr-push`
 */
export const StoredApiKey = t.type({
  /** Name of instance */
  organizationName: t.string,
  /** API key */
  apiKey: t.string,
  /** Organization ID API key is for */
  organizationId: t.string,
});

/** Type override */
export type StoredApiKey = t.TypeOf<typeof StoredApiKey>;

/**
 * Minimal set required to mark as completed
 */
export const DataFlowCsvInput = t.intersection([
  t.type({
    /** The value of the data flow (host or regex) */
    'Connections Made To': t.string,
    /** The type of the data flow */
    Type: DataFlowScopeCodec,
    /** The CSV of purposes mapped to that data flow */
    Purpose: t.string,
  }),
  t.partial({
    /** The service that the data flow relates to */
    Service: t.string,
    /** Notes and descriptions for the data flow */
    Notes: t.string,
    /** Set of data flow owners */
    Owners: t.string,
    /** Set of data flow team owners */
    Teams: t.string,
    /** LIVE vs NEEDS_REVIEW aka Approved vs Triage  */
    Status: ConsentTrackerStatusCodec,
  }),
  // Custom attributes
  t.record(t.string, t.string),
]);

/** Type override */
export type DataFlowCsvInput = t.TypeOf<typeof DataFlowCsvInput>;

export const CookieCsvInput = t.intersection([
  t.type({
    /** The value of the cookie */
    Name: t.string,
    /** The CSV of purposes mapped to that cookie */
    Purpose: t.string,
  }),
  t.partial({
    /** The service that the cookie relates to */
    Service: t.string,
    /** Notes and descriptions for the cookie */
    Notes: t.string,
    /** Set of cookie owners */
    Owners: t.string,
    /** Set of cookie team owners */
    Teams: t.string,
    /** LIVE vs NEEDS_REVIEW aka Approved vs Triage  */
    Status: ConsentTrackerStatusCodec,
  }),
  // Custom attributes
  t.record(t.string, t.string),
]);

/** Type override */
export type CookieCsvInput = t.TypeOf<typeof CookieCsvInput>;

/**
 * Export of (await airgap.getMetadata()).services
 */
export const ConsentManagerServiceMetadata = t.type({
  /** The title of the service */
  title: t.string,
  /** The description */
  description: t.string,
  /** Cookies */
  cookies: t.array(
    t.type({
      /** Name of cookie */
      name: t.string,
      /** Allowed purposes */
      trackingPurposes: t.array(t.string),
    }),
  ),
  /** Data Flows */
  dataFlows: t.array(
    t.type({
      /** Value of data flow */
      value: t.string,
      /** Type of data flow */
      type: DataFlowScopeCodec,
      /** Allowed purposes */
      trackingPurposes: t.array(t.string),
    }),
  ),
});

/** Type override */
export type ConsentManagerServiceMetadata = t.TypeOf<typeof ConsentManagerServiceMetadata>;

/** The columns of a row of a OneTrust Assessment form to import into Transcend. */
const OneTrustAssessmentColumnInput = t.intersection([
  t.type({
    /** The title of the column */
    title: t.string,
  }),
  t.partial({
    /** The optional value of the column */
    value: t.string,
  }),
]);

/** A row with information of the OneTrust assessment form to import into Transcend */
const OneTrustAssessmentRowInput = t.type({
  /** A list of columns within this row. */
  columns: t.array(OneTrustAssessmentColumnInput),
});

/** Input for importing multiple OneTrust assessment forms into Transcend */
export const ImportOnetrustAssessmentsInput = t.partial({
  /** 'The rows of the CSV file.' */
  rows: t.array(OneTrustAssessmentRowInput),
  /** 'The json record representing the assessment.' */
  json: t.string,
});
/** Type override */
export type ImportOnetrustAssessmentsInput = t.TypeOf<typeof ImportOnetrustAssessmentsInput>;
