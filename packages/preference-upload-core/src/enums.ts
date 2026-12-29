/** Machine readable reason for one validation issue. */
export const PreferenceImportValidationIssueCode = {
  /** Header column with no mapping in the config */
  UnmappedColumn: 'unmapped-column',
  /** Mapped column missing from the file header */
  MissingColumn: 'missing-column',
  /** Cell value with no mapping in the config */
  UnmappedValue: 'unmapped-value',
  /** Comma-separated token with no mapping in the config */
  UnmappedToken: 'unmapped-token',
  /** Identifier column missing, or an empty identifier cell */
  MissingIdentifier: 'missing-identifier',
  /** Timestamp cell that is not an ISO date or datetime */
  InvalidTimestamp: 'invalid-timestamp',
  /** Purpose has preference values on the row but no enabled boolean value */
  MissingPurposeEnabled: 'missing-purpose-enabled',
  /** Birth date cell outside YYYY-MM-DD, YYYY-MM, and MM-YYYY */
  InvalidBirthDate: 'invalid-birth-date',
  /** Two columns give the same purpose different enabled values on one row */
  ConflictingPurposeValue: 'conflicting-purpose-value',
  /** Two columns give the same preference topic different values on one row, or one cell maps to multiple values for a single-select topic */
  ConflictingValue: 'conflicting-value',
} as const;
/** Machine readable reason for one validation issue. */
export type PreferenceImportValidationIssueCode =
  (typeof PreferenceImportValidationIssueCode)[keyof typeof PreferenceImportValidationIssueCode];

/** How one preference cell resolves against its column mapping. */
export const ResolvedPreferenceCellKind = {
  /** The cell carries no preference */
  Omit: 'omit',
  /** The cell maps to a boolean choice */
  Boolean: 'boolean',
  /** The whole cell maps to a string */
  String: 'string',
  /** Every surviving token maps to a string */
  SelectValues: 'selectValues',
  /** Some surviving token has no string mapping, or maps to a boolean */
  Unmapped: 'unmapped',
} as const;
/** How one preference cell resolves against its column mapping. */
export type ResolvedPreferenceCellKind =
  (typeof ResolvedPreferenceCellKind)[keyof typeof ResolvedPreferenceCellKind];
