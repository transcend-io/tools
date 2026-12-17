import { normalizeTranscendInput, type TranscendInput } from './codecs.js';
import { PreviewResourceKind } from './preview/enums.js';
import { RESOURCE_DEFINITIONS, type ResourceDefinition } from './preview/resourceDefinitions.js';

/** Computes the natural identity of a section row, or undefined when the row cannot be keyed */
export type TranscendInputRowKey = (row: Record<string, unknown>) => string | undefined;

function stringField(row: Record<string, unknown>, field: string): string | undefined {
  const value = row[field];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

const dataFlowRowKey: TranscendInputRowKey = (row) => {
  const type = stringField(row, 'type');
  const value = stringField(row, 'value');
  return type !== undefined && value !== undefined ? `${type}:${value}` : undefined;
};

const cookieRowKey: TranscendInputRowKey = (row) => {
  const name = stringField(row, 'name');
  // Matches the `uniqueTrackers` check: a cookie is keyed by name and isRegex
  return name !== undefined ? `${name}:${row.isRegex === true}` : undefined;
};

/** Hosts compare trimmed and case-insensitively, matching the `uniqueConsentSiteHosts` check */
function normalizedConsentHost(host: string): string {
  return host.trim().toLowerCase();
}

const consentSiteRowKey: TranscendInputRowKey = (row) => {
  const host = stringField(row, 'host')?.trim();
  return host ? normalizedConsentHost(host) : undefined;
};

const nameRowKey: TranscendInputRowKey = (row) => stringField(row, 'name');

// Push matches purposes by trackingType, so a renamed purpose is the same row and two
// purposes that merely share a display name stay separate rows
const purposeRowKey: TranscendInputRowKey = (row) => stringField(row, 'trackingType');

/**
 * Sections whose rows carry a natural identity across files. Rows in these sections merge by
 * identity instead of concatenating, so the same cookie, data flow, or site appearing in two
 * files becomes one row (or a reported conflict) rather than a duplicate.
 */
export const TRANSCEND_INPUT_ROW_KEYS: Record<string, TranscendInputRowKey> = {
  'consent-sites': consentSiteRowKey,
  cookies: cookieRowKey,
  'data-flows': dataFlowRowKey,
  partitions: nameRowKey,
  purposes: purposeRowKey,
};

/**
 * Identity for merge purposes. The native keys above take precedence; every other list
 * section reuses the identity push matches on (see `RESOURCE_DEFINITIONS`), so the same
 * team, vendor, or data silo in two files merges or conflicts instead of silently
 * duplicating. `enrichers` is the deprecated spelling of `preflights` and shares its
 * identity. Sections without an identity (object sections and pull-only lists) return
 * undefined and fall back to concatenation with exact duplicates removed.
 *
 * @param section - Top-level transcend.yml section
 * @returns Row key function for the section, if it has an identity
 */
function rowKeyForSection(section: string): TranscendInputRowKey | undefined {
  const nativeKey = TRANSCEND_INPUT_ROW_KEYS[section];
  if (nativeKey !== undefined) {
    return nativeKey;
  }
  const definitionKey = section === 'enrichers' ? 'preflights' : section;
  const definition = (RESOURCE_DEFINITIONS as Partial<Record<string, ResourceDefinition>>)[
    definitionKey
  ];
  return definition?.kind === PreviewResourceKind.List ? definition.identity : undefined;
}

/** A value that could not be reconciled across two input files */
export interface TranscendMergeConflict {
  /** Top-level transcend.yml section, e.g. `data-flows` */
  section: string;
  /** Natural key of the row, or the section name for object sections */
  key: string;
  /** Fields that carry different values in the two files */
  fields: string[];
  /** Index into the inputs array of the first file that defined the row */
  firstInputIndex: number;
  /** Index of the file that conflicted with it */
  secondInputIndex: number;
}

/** Result of `mergeTranscendInputsStrict` */
export interface MergeTranscendInputsStrictResult {
  /** Best-effort merged input. Do not write it out when `conflicts` is non-empty */
  merged: TranscendInput;
  /** Every value that differed between files. Empty when the merge is clean */
  conflicts: TranscendMergeConflict[];
}

function cloneValue<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

/** JSON.stringify with object keys sorted, so key order never counts as a difference */
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableStringify(entry)).join(',')}]`;
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entryValue]) => entryValue !== undefined)
      .sort(([firstKey], [secondKey]) => (firstKey < secondKey ? -1 : 1));
    return `{${entries
      .map(([key, entryValue]) => `${JSON.stringify(key)}:${stableStringify(entryValue)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}

/**
 * Equality for merge purposes. Arrays of strings (such as `trackingPurposes`) compare as sets,
 * so a reordered list is not a conflict. Everything else compares by stable JSON value.
 */
function mergeValuesEqual(first: unknown, second: unknown): boolean {
  if (
    Array.isArray(first) &&
    Array.isArray(second) &&
    first.every((entry) => typeof entry === 'string') &&
    second.every((entry) => typeof entry === 'string')
  ) {
    const sortStrings = (values: string[]): string[] => [...values].sort();
    return (
      stableStringify(sortStrings(first as string[])) ===
      stableStringify(sortStrings(second as string[]))
    );
  }
  return stableStringify(first) === stableStringify(second);
}

/**
 * Merge `incoming` fields into `existing` row in place. Returns the fields that differ.
 * Empty `owners`/`teams` arrays count as unset (pull emits `[]` for unassigned rows), so
 * they never conflict and never block a real value from the other file. Consent-site
 * hosts that differ only in case or surrounding whitespace are the same host.
 */
function mergeRowFields(
  section: string,
  existingRow: Record<string, unknown>,
  incomingRow: Record<string, unknown>,
): string[] {
  const differingFields: string[] = [];
  Object.entries(incomingRow).forEach(([field, incomingValue]) => {
    if (incomingValue === undefined) {
      return;
    }
    const isOwnersOrTeams = field === 'owners' || field === 'teams';
    if (isOwnersOrTeams && Array.isArray(incomingValue) && incomingValue.length === 0) {
      return;
    }
    const existingValue = existingRow[field];
    if (existingValue === undefined) {
      existingRow[field] = cloneValue(incomingValue);
    } else if (isOwnersOrTeams && Array.isArray(existingValue) && existingValue.length === 0) {
      existingRow[field] = cloneValue(incomingValue);
    } else if (
      section === 'consent-sites' &&
      field === 'host' &&
      typeof existingValue === 'string' &&
      typeof incomingValue === 'string' &&
      normalizedConsentHost(existingValue) === normalizedConsentHost(incomingValue)
    ) {
      return;
    } else if (!mergeValuesEqual(existingValue, incomingValue)) {
      differingFields.push(field);
    }
  });
  return differingFields;
}

/**
 * Recursively merge two object-section values (such as `consent-manager`). Fields present in
 * only one value are kept. Differing leaves are collected as dotted field paths.
 * `consent-manager.domains` is the one list that unions instead of conflicting, because site
 * groups legitimately own disjoint domain lists that belong in one merged file.
 */
function mergeObjectValues(
  section: string,
  path: string,
  existingValue: unknown,
  incomingValue: unknown,
  differingPaths: string[],
): unknown {
  if (mergeValuesEqual(existingValue, incomingValue)) {
    return existingValue;
  }
  const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);
  if (!isPlainObject(existingValue) || !isPlainObject(incomingValue)) {
    if (
      path === 'consent-manager.domains' &&
      Array.isArray(existingValue) &&
      Array.isArray(incomingValue)
    ) {
      const domains = [...existingValue];
      incomingValue.forEach((domain) => {
        if (!domains.includes(domain)) {
          domains.push(domain);
        }
      });
      return domains;
    }
    differingPaths.push(path === section ? section : path);
    return existingValue;
  }
  const mergedObject: Record<string, unknown> = { ...existingValue };
  Object.entries(incomingValue).forEach(([field, incomingFieldValue]) => {
    if (incomingFieldValue === undefined) {
      return;
    }
    const fieldPath = `${path}.${field}`;
    if (mergedObject[field] === undefined) {
      mergedObject[field] = cloneValue(incomingFieldValue);
    } else {
      mergedObject[field] = mergeObjectValues(
        section,
        fieldPath,
        mergedObject[field],
        incomingFieldValue,
        differingPaths,
      );
    }
  });
  return mergedObject;
}

/**
 * Merge several parsed transcend.yml inputs into one, failing loudly on disagreement.
 *
 * Rows in keyed sections (see `TRANSCEND_INPUT_ROW_KEYS`, plus the push identity of every
 * other list section) merge by natural identity: fields present in only one file are filled
 * in, and fields that carry different values in two files are reported as conflicts instead
 * of silently overwriting. Every row passes through this path, including rows from the first
 * input, so duplicate identities within one file merge or conflict like duplicates across
 * files. Object sections such as `consent-manager` merge field by field under the same rule,
 * except `domains`, which unions. Sections with no identity (pull-only lists) concatenate
 * with exact duplicates removed.
 *
 * @param inputs - Parsed inputs, in priority order for output row ordering
 * @returns The merged input plus every conflict found
 */
export function mergeTranscendInputsStrict(
  inputs: TranscendInput[],
): MergeTranscendInputsStrictResult {
  const conflicts: TranscendMergeConflict[] = [];
  const merged: Record<string, unknown> = {};
  // `${section}\0${rowKey}` -> index of the input that first defined the row
  const rowProvenance = new Map<string, number>();
  // section -> index of the input that first defined an object section
  const sectionProvenance = new Map<string, number>();
  // section -> (rowKey -> row object inside `merged`)
  const keyedRowsBySection = new Map<string, Map<string, Record<string, unknown>>>();

  inputs.forEach((input, inputIndex) => {
    // Fold the deprecated `enrichers` spelling into `preflights` up front so the two
    // spellings merge by identity instead of duplicating after normalization
    Object.entries(normalizeTranscendInput(input)).forEach(([section, sectionValue]) => {
      if (sectionValue === undefined) {
        return;
      }
      const existingSection = merged[section];
      const rowKeyFn = rowKeyForSection(section);

      // Array sections always route through the merge path, starting from an empty list,
      // so rows in the first input dedupe and conflict-check the same way later rows do
      if (
        Array.isArray(sectionValue) &&
        (existingSection === undefined || Array.isArray(existingSection))
      ) {
        if (existingSection === undefined) {
          merged[section] = [];
          sectionProvenance.set(section, inputIndex);
        }
        const mergedRows = merged[section] as Record<string, unknown>[];
        if (rowKeyFn !== undefined) {
          let keyedRows = keyedRowsBySection.get(section);
          if (keyedRows === undefined) {
            keyedRows = new Map();
            keyedRowsBySection.set(section, keyedRows);
          }
          const keyedRowsForSection = keyedRows;
          (sectionValue as Record<string, unknown>[]).forEach((incomingRow) => {
            const isRowObject =
              incomingRow !== null &&
              typeof incomingRow === 'object' &&
              !Array.isArray(incomingRow);
            const rowKey = isRowObject ? rowKeyFn(incomingRow) : undefined;
            const existingRow = rowKey !== undefined ? keyedRowsForSection.get(rowKey) : undefined;
            if (rowKey === undefined || existingRow === undefined) {
              const appendedRow = cloneValue(incomingRow);
              if (
                section === 'consent-sites' &&
                isRowObject &&
                typeof appendedRow.host === 'string'
              ) {
                appendedRow.host = appendedRow.host.trim();
              }
              mergedRows.push(appendedRow);
              if (rowKey !== undefined) {
                keyedRowsForSection.set(rowKey, appendedRow);
                rowProvenance.set(`${section}\u0000${rowKey}`, inputIndex);
              }
              return;
            }
            const differingFields = mergeRowFields(section, existingRow, incomingRow);
            if (differingFields.length > 0) {
              conflicts.push({
                section,
                key: rowKey,
                fields: differingFields,
                firstInputIndex: rowProvenance.get(`${section}\u0000${rowKey}`) ?? inputIndex,
                secondInputIndex: inputIndex,
              });
            }
          });
          return;
        }
        (sectionValue as Record<string, unknown>[]).forEach((incomingRow) => {
          if (!mergedRows.some((existingRow) => mergeValuesEqual(existingRow, incomingRow))) {
            mergedRows.push(cloneValue(incomingRow));
          }
        });
        return;
      }

      if (existingSection === undefined) {
        merged[section] = cloneValue(sectionValue);
        sectionProvenance.set(section, inputIndex);
        return;
      }

      const differingPaths: string[] = [];
      merged[section] = mergeObjectValues(
        section,
        section,
        existingSection,
        sectionValue,
        differingPaths,
      );
      if (differingPaths.length > 0) {
        conflicts.push({
          section,
          key: section,
          fields: differingPaths,
          firstInputIndex: sectionProvenance.get(section) ?? inputIndex,
          secondInputIndex: inputIndex,
        });
      }
    });
  });

  return { merged: normalizeTranscendInput(merged as TranscendInput), conflicts };
}
