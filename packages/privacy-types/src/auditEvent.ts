/**
 * All possible events to add to the audit log
 */
export const AuditEventCode = {
  ActionItem: 'ACTION_ITEM',
  Action: 'ACTION',
  AirgapBundle: 'AIRGAP_BUNDLE',
  // Deprecated - DO NOT USE
  AirgapBundleVersion: 'AIRGAP_BUNDLE_VERSION',
  AirgapBundleDeployment: 'AIRGAP_BUNDLE_DEPLOYMENT',
  AirgapCookie: 'AIRGAP_COOKIE',
  AirgapDataFlow: 'AIRGAP_DATA_FLOW',
  AirgapCookieOwner: 'AIRGAP_COOKIE_OWNER',
  AirgapCookieTeam: 'AIRGAP_COOKIE_TEAM',
  AirgapDataFlowOwner: 'AIRGAP_DATA_FLOW_OWNER',
  AirgapDataFlowTeam: 'AIRGAP_DATA_FLOW_TEAM',
  AirgapTheme: 'AIRGAP_THEME',
  AssessmentAnswer: 'ASSESSMENT_ANSWER',
  AssessmentForm: 'ASSESSMENT_FORM',
  AssessmentFormAssignee: 'ASSESSMENT_FORM_ASSIGNEE',
  AssessmentFormComment: 'ASSESSMENT_FORM_COMMENT',
  AssessmentFormReviewer: 'ASSESSMENT_FORM_REVIEWER',
  AssessmentFormTemplate: 'ASSESSMENT_FORM_TEMPLATE',
  AssessmentGroup: 'ASSESSMENT_GROUP',
  AssessmentQuestion: 'ASSESSMENT_QUESTION',
  AssessmentQuestionComment: 'ASSESSMENT_QUESTION_COMMENT',
  AssessmentSectionComment: 'ASSESSMENT_SECTION_COMMENT',
  AssessmentSection: 'ASSESSMENT_SECTION',
  AssessmentSectionAssignee: 'ASSESSMENT_SECTION_ASSIGNEE',
  AssessmentEmailSet: 'ASSESSMENT_EMAIL_SET',
  CustomFunction: 'CUSTOM_FUNCTION',
  CustomFunctionCode: 'CUSTOM_FUNCTION_CODE',
  CustomFunctionCodeContext: 'CUSTOM_FUNCTION_CODE_CONTEXT',
  CustomFunctionEnvironmentVariable: 'CUSTOM_FUNCTION_ENVIRONMENT_VARIABLE',
  CustomFunctionOwner: 'CUSTOM_FUNCTION_OWNER',
  CustomFunctionRun: 'CUSTOM_FUNCTION_RUN',
  CustomFunctionTeam: 'CUSTOM_FUNCTION_TEAM',
  DataPoint: 'DATA_POINT',
  DataPointAction: 'DATA_POINT_ACTION',
  DataPointLevelDescription: 'DATA_POINT_LEVEL_DESCRIPTION',
  DataPointLevelOwner: 'DATA_POINT_LEVEL_OWNER',
  DataPointLevelTeam: 'DATA_POINT_LEVEL_TEAM',
  DataPointOwner: 'DATA_POINT_OWNER',
  DataPointTeam: 'DATA_POINT_TEAM',
  DataReport: 'DATA_REPORT',
  DataSilo: 'DATA_SILO',
  DataSiloRestore: 'DATA_SILO_RESTORE',
  DataSiloApiKey: 'DATA_SILO_API_KEY',
  DataSiloAttribute: 'DATA_SILO_ATTRIBUTE',
  AirgapCookieAttribute: 'AIRGAP_COOKIE_ATTRIBUTE',
  AirgapDataFlowAttribute: 'AIRGAP_DATA_FLOW_ATTRIBUTE',
  AirgapCookiePurpose: 'AIRGAP_COOKIE_PURPOSE',
  AirgapDataFlowPurpose: 'AIRGAP_DATA_FLOW_PURPOSE',
  DataSiloOwner: 'DATA_SILO_OWNER',
  DataSiloPlugin: 'DATA_SILO_PLUGIN',
  DataSiloDataSubCategory: 'DATA_SILO_DATA_SUB_CATEGORY',
  DataSiloProcessingActivity: 'DATA_SILO_PROCESSING_ACTIVITY',
  DataSiloProcessingPurposeSubCategory: 'DATA_SILO_PROCESSING_PURPOSE_SUB_CATEGORY',
  DataSiloSaaSCategory: 'DATA_SILO_SAAS_CATEGORY',
  DataSiloSubjectDenies: 'DATA_SILO_SUBJECT_BLOCKLIST',
  DataSiloTeam: 'DATA_SILO_TEAM',
  DataSiloDataSilo: 'DATA_SILO_DATA_SILO',
  DataSiloVendor: 'DATA_SILO_VENDOR',
  DataSiloBusinessEntity: 'DATA_SILO_BUSINESS_ENTITY',
  DataSiloDependentDataSilo: 'DATA_SILO_DEPENDENT_DATA_SILO',
  DataSiloRateLimit: 'DATA_SILO_RATE_LIMIT',
  LookupProcess: 'LOOKUP_PROCESS',
  BusinessEntity: 'BUSINESS_ENTITY',
  BusinessEntityAttribute: 'BUSINESS_ENTITY_ATTRIBUTE',
  BusinessEntityTeam: 'BUSINESS_ENTITY_TEAM',
  BusinessEntityOwner: 'BUSINESS_ENTITY_OWNER',
  Vendor: 'VENDOR',
  VendorOwner: 'VENDOR_OWNER',
  VendorTeam: 'VENDOR_TEAM',
  VendorBusinessEntity: 'VENDOR_BUSINESS_ENTITY',
  VendorAttribute: 'VENDOR_ATTRIBUTE',
  VendorAiUsage: 'VENDOR_AI_USAGE',
  /**
   * A write to a global `saaSVendor` / `catalog` reference row, e.g. when a
   * Vendor AI Usage draft is approved (Project Raven). Distinct from `Vendor`,
   * which tracks org-scoped vendor instances.
   */
  SaaSVendor: 'SAAS_VENDOR',
  DataSubCategory: 'DATA_SUB_CATEGORY',
  Identifier: 'IDENTIFIER',
  IdentifierAction: 'IDENTIFIER_ACTION',
  IdentifierDataSilo: 'IDENTIFIER_DATA_SILO',
  IdentifierSubject: 'IDENTIFIER_SUBJECT',
  ProcessingActivity: 'PROCESSING_ACTIVITY',
  ProcessingActivityAttribute: 'PROCESSING_ACTIVITY_ATTRIBUTE',
  ProcessingActivityDataSilo: 'PROCESSING_ACTIVITY_DATA_SILO',
  ProcessingPurposeSubCategory: 'PROCESSING_PURPOSE_SUB_CATEGORY',
  ProcessingPurposeSubCategoryOwner: 'PROCESSING_PURPOSE_SUB_CATEGORY_OWNER',
  ProcessingPurposeSubCategoryTeam: 'PROCESSING_PURPOSE_SUB_CATEGORY_TEAM',
  DataSubCategoryOwner: 'DATA_SUB_CATEGORY_OWNER',
  DataSubCategoryTeam: 'DATA_SUB_CATEGORY_TEAM',
  ProcessingPurposeSubCategoryAttribute: 'PROCESSING_PURPOSE_SUB_CATEGORY_ATTRIBUTE',
  DataSubCategoryAttribute: 'DATA_SUB_CATEGORY_ATTRIBUTE',
  SubDataPoint: 'SUB_DATA_POINT',
  SubDataPointAttribute: 'SUB_DATA_POINT_ATTRIBUTE',
  SubDataPointDataSubCategory: 'SUB_DATA_POINT_DATA_SUB_CATEGORY',
  SubDataPointProcessingActivity: 'SUB_DATA_POINT_PROCESSING_ACTIVITY',
  SubDataPointProcessingPurposeSubCategory: 'SUB_DATA_POINT_PROCESSING_PURPOSE_SUB_CATEGORY',
  SubDataPointSubject: 'SUB_DATA_POINT_SUBJECT',
  Message: 'MESSAGE',
  PrivacyCenter: 'PRIVACY_CENTER',
  PrivacyCenterPublish: 'PRIVACY_CENTER_PUBLISH',
  PrivacyCenterEmailSenderAddress: 'PRIVACY_CENTER_EMAIL_SENDER_ADDRESS',
  EmailDomain: 'EMAIL_DOMAIN',
  EmailSenderAddress: 'EMAIL_SENDER_ADDRESS',
  EmailSenderAddressAttributeValue: 'EMAIL_SENDER_ADDRESS_ATTRIBUTE_VALUE',
  Theme: 'THEME',
  DataCollection: 'DATA_COLLECTION',
  AssetFile: 'ASSET_FILE',
  Policy: 'POLICY',
  PolicyVersion: 'POLICY_VERSION',
  Experience: 'EXPERIENCE',
  ExperiencePurpose: 'EXPERIENCE_PURPOSE',
  TrackingPurpose: 'TRACKING_PURPOSE',
  Preference: 'PREFERENCE',
  ScannedObject: 'SCANNED_OBJECT',
  UnstructuredSubDataPointRecommendation: 'UNSTRUCTURED_SUB_DATA_POINT_RECOMMENDATION',
  Sombra: 'SOMBRA',
  SombraApiKey: 'SOMBRA_API_KEY',
  SombraOwner: 'SOMBRA_OWNER',
  SombraVersion: 'SOMBRA_VERSION',
  OrgTcfPurpose: 'ORG_TCF_PURPOSE',
  OrgTcfSpecialFeature: 'ORG_TCF_SPECIAL_FEATURE',
  OrgTcfPurposePurpose: 'ORG_TCF_PURPOSE_PURPOSE',
  OrgTcfSpecialFeaturePurpose: 'ORG_TCF_SPECIAL_FEATURE_PURPOSE',
  ConsentApplication: 'CONSENT_APPLICATION',
  ConsentSdk: 'CONSENT_SDK',
  ConsentService: 'CONSENT_SERVICE',
  ConsentSite: 'CONSENT_SITE',
  ConsentSiteAttribute: 'CONSENT_SITE_ATTRIBUTE',
  ConsentSiteOwner: 'CONSENT_SITE_OWNER',
  ConsentSiteTeam: 'CONSENT_SITE_TEAM',
  ConsentSitePathOwner: 'CONSENT_SITE_PATH_OWNER',
  ConsentSitePathTeam: 'CONSENT_SITE_PATH_TEAM',
  AirgapBundleTcfStack: 'AIRGAP_BUNDLE_TCF_STACK',
  AirgapPartition: 'AIRGAP_PARTITION',
  ConsentPartitionPurge: 'CONSENT_PARTITION_PURGE',
  ConsentPartitionMode: 'CONSENT_PARTITION_MODE',
  AirgapPrefixModule: 'AIRGAP_PREFIX_MODULE',
  AirgapPrefixModuleRelease: 'AIRGAP_PREFIX_MODULE_RELEASE',
  AirgapBundleAirgapPrefixModule: 'AIRGAP_BUNDLE_AIRGAP_PREFIX_MODULE',
  AirgapBundleAirgapPrefixModuleSettings: 'AIRGAP_BUNDLE_AIRGAP_PREFIX_MODULE_SETTINGS',
  RiskFramework: 'RISK_FRAMEWORK',
  RiskLevel: 'RISK_LEVEL',
  RiskCategory: 'RISK_CATEGORY',
  RiskCategoryOwner: 'RISK_CATEGORY_OWNER',
  RiskCategoryTeam: 'RISK_CATEGORY_TEAM',
  RiskMatrixColumn: 'RISK_MATRIX_COLUMN',
  RiskMatrixRow: 'RISK_MATRIX_ROW',
  PreferenceOption: 'PREFERENCE_OPTION',
  PreferenceTopic: 'PREFERENCE_TOPIC',
  ConsentWorkflowTrigger: 'CONSENT_WORKFLOW_TRIGGER',
  RegionReprompt: 'REGION_REPROMPT',
  PurposeDataPoint: 'PURPOSE_DATA_POINT',
  PreferenceTopicOptionValueDataPoint: 'PREFERENCE_TOPIC_OPTION_VALUE_DATA_POINT',
  WorkflowPreferenceMappingConfig: 'WORKFLOW_PREFERENCE_MAPPING_CONFIG',
  Feature: 'FEATURE',
  User: 'USER',
  UserTeam: 'USER_TEAM',
  UserScope: 'USER_SCOPE',
  UserDataSilo: 'USER_DATA_SILO',
  ApiKey: 'API_KEY',
  ApiKeyScope: 'API_KEY_SCOPE',
  ApiKeyDataSilo: 'API_KEY_DATA_SILO',
  Subject: 'DATA_SUBJECT',
  VendorList: 'VENDOR_LIST',
  ConsentUiVariant: 'CONSENT_UI_VARIANT',
  ConsentUiTheme: 'CONSENT_UI_THEME',
  WorkflowConfig: 'WORKFLOW_CONFIG',
  RequestConfigurationsToWorkflowsMigration: 'REQUEST_CONFIGURATIONS_TO_WORKFLOWS_MIGRATION',
  WorkflowConfigDataSilo: 'WORKFLOW_CONFIG_DATA_SILO',
  WorkflowConfigEnricher: 'WORKFLOW_CONFIG_ENRICHER',
  WorkflowConfigCommunication: 'WORKFLOW_CONFIG_COMMUNICATION',
  WorkflowConfigIdentifier: 'WORKFLOW_CONFIG_IDENTIFIER',
  WorkflowConfigAttributeKey: 'WORKFLOW_CONFIG_ATTRIBUTE_KEY',
  WorkflowConfigDataSiloAttributeValue: 'WORKFLOW_CONFIG_DATA_SILO_ATTRIBUTE_VALUE',
  WorkflowConfigIngressDataSilo: 'WORKFLOW_CONFIG_INGRESS_DATA_SILO',
  MaestroRule: 'MAESTRO_RULE',
  MaestroRuleOwner: 'MAESTRO_RULE_OWNER',
  MaestroRuleTeam: 'MAESTRO_RULE_TEAM',
  MaestroRuleTrigger: 'MAESTRO_RULE_TRIGGER',
  MaestroRuleExecution: 'MAESTRO_RULE_EXECUTION',
  MaestroSecret: 'MAESTRO_SECRET',
  MaestroCustomFunction: 'MAESTRO_CUSTOM_FUNCTION',
  /** DROP run lifecycle events (download, commit, report-back, etc.) */
  DropRun: 'DROP_RUN',
  /** DROP broker credential / automation settings */
  DropBrokerCredential: 'DROP_BROKER_CREDENTIAL',
} as const;

/** All possible events to add to the audit log */
export type AuditEventCode = (typeof AuditEventCode)[keyof typeof AuditEventCode];

/** Workspace product domains for the unified Audit Trail (`?product=...`). */
export const AuditTrailProductScopeId = {
  DataInventory: 'data-inventory',
  Consent: 'consent',
  Preferences: 'preferences',
  DsrWorkflows: 'dsr-workflows',
  PrivacyCenter: 'privacy-center',
  Assessments: 'assessments',
  Sombra: 'sombra',
  DeveloperTools: 'developer-tools',
  Administration: 'administration',
} as const;

/** Workspace product domains for the unified Audit Trail (`?product=...`) */
export type AuditTrailProductScopeId =
  (typeof AuditTrailProductScopeId)[keyof typeof AuditTrailProductScopeId];

/** GraphQL enum member for a product scope slug: upper case, with dashes as underscores. */
type AuditTrailProductScopeGraphQLValue<Scope extends string> =
  Scope extends `${infer Head}-${infer Tail}`
    ? `${Uppercase<Head>}_${AuditTrailProductScopeGraphQLValue<Tail>}`
    : Uppercase<Scope>;

/**
 * GraphQL enum members for audit trail product scopes, derived from the slug
 * IDs above. Slug IDs contain dashes, which GraphQL enum values cannot contain.
 */
export type AuditTrailProductScopeIdGraphQL =
  AuditTrailProductScopeGraphQLValue<AuditTrailProductScopeId>;

/**
 * GraphQL enum member for a product scope slug ID, for example `data-inventory`
 * becomes `DATA_INVENTORY`.
 */
export function auditTrailProductScopeIdToGraphQL(
  scope: AuditTrailProductScopeId,
): AuditTrailProductScopeIdGraphQL {
  return scope.toUpperCase().replaceAll('-', '_') as AuditTrailProductScopeIdGraphQL;
}

/**
 * Product scope slug ID for a GraphQL enum member, for example `DATA_INVENTORY`
 * becomes `data-inventory`.
 */
export function auditTrailProductScopeIdFromGraphQL(
  scope: AuditTrailProductScopeIdGraphQL,
): AuditTrailProductScopeId {
  return scope.toLowerCase().replaceAll('_', '-') as AuditTrailProductScopeId;
}
