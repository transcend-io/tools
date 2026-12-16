import { normalizeTranscendInput, type TranscendInput } from './codecs.js';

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

const consentSiteRowKey: TranscendInputRowKey = (row) => {
  const host = stringField(row, 'host');
  return host !== undefined ? host.toLowerCase() : undefined;
};

const nameRowKey: TranscendInputRowKey = (row) => stringField(row, 'name');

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
  purposes: nameRowKey,
};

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

/** Merge `incoming` fields into `existing` row in place. Returns the fields that differ */
function mergeRowFields(
  existingRow: Record<string, unknown>,
  incomingRow: Record<string, unknown>,
): string[] {
  const differingFields: string[] = [];
  Object.entries(incomingRow).forEach(([field, incomingValue]) => {
    if (incomingValue === undefined) {
      return;
    }
    if (existingRow[field] === undefined) {
      existingRow[field] = cloneValue(incomingValue);
    } else if (!mergeValuesEqual(existingRow[field], incomingValue)) {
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
 * Rows in keyed sections (see `TRANSCEND_INPUT_ROW_KEYS`) merge by natural identity: fields
 * present in only one file are filled in, and fields that carry different values in two files
 * are reported as conflicts instead of silently overwriting. Object sections such as
 * `consent-manager` merge field by field under the same rule, except `domains`, which unions.
 * Every other array section concatenates with exact duplicates removed.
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
    Object.entries(input).forEach(([section, sectionValue]) => {
      if (sectionValue === undefined) {
        return;
      }
      const existingSection = merged[section];
      if (existingSection === undefined) {
        merged[section] = cloneValue(sectionValue);
        sectionProvenance.set(section, inputIndex);
        const rowKeyFn = TRANSCEND_INPUT_ROW_KEYS[section];
        if (rowKeyFn !== undefined && Array.isArray(sectionValue)) {
          const keyedRows = new Map<string, Record<string, unknown>>();
          (merged[section] as Record<string, unknown>[]).forEach((row) => {
            const rowKey = rowKeyFn(row);
            if (rowKey !== undefined) {
              keyedRows.set(rowKey, row);
              rowProvenance.set(`${section}\u0000${rowKey}`, inputIndex);
            }
          });
          keyedRowsBySection.set(section, keyedRows);
        }
        return;
      }

      if (Array.isArray(sectionValue) && Array.isArray(existingSection)) {
        const rowKeyFn = TRANSCEND_INPUT_ROW_KEYS[section];
        if (rowKeyFn !== undefined) {
          let keyedRows = keyedRowsBySection.get(section);
          if (keyedRows === undefined) {
            keyedRows = new Map();
            keyedRowsBySection.set(section, keyedRows);
          }
          (sectionValue as Record<string, unknown>[]).forEach((incomingRow) => {
            const rowKey = rowKeyFn(incomingRow);
            const existingRow = rowKey !== undefined ? keyedRows.get(rowKey) : undefined;
            if (rowKey === undefined || existingRow === undefined) {
              const appendedRow = cloneValue(incomingRow);
              existingSection.push(appendedRow);
              if (rowKey !== undefined) {
                keyedRows.set(rowKey, appendedRow);
                rowProvenance.set(`${section}\u0000${rowKey}`, inputIndex);
              }
              return;
            }
            const differingFields = mergeRowFields(existingRow, incomingRow);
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
          if (
            !(existingSection as Record<string, unknown>[]).some((existingRow) =>
              mergeValuesEqual(existingRow, incomingRow),
            )
          ) {
            existingSection.push(cloneValue(incomingRow));
          }
        });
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
