import { normalizeTranscendInput, type TranscendInput } from './codecs.js';
import { TRANSCEND_INPUT_ROW_KEYS } from './mergeTranscendInputsStrict.js';

/**
 * Row fields that live in git, not in the API pull. A pull refreshes classification state
 * (status, purposes, description), but ownership curation stays with the repo file.
 */
const PULLED_ROW_PRESERVED_FIELDS = ['attributes', 'owners', 'teams'];

function cloneValue<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Empty `owners`/`teams` arrays count as unset: pull emits `[]` for unassigned rows, so an
 * empty repo list must not block pulled values, and an empty pulled list must not erase
 * repo curation.
 */
function isEmptyOwnersOrTeams(field: string, value: unknown): boolean {
  return (field === 'owners' || field === 'teams') && Array.isArray(value) && value.length === 0;
}

/**
 * Deep-merge a pulled object-section value into the repo value. Nested plain objects merge
 * field by field (the pull wins per leaf, repo-only nested fields survive); anything else
 * (scalars, arrays) is replaced by the pull, matching per-field pull semantics.
 */
function mergePulledObjectValue(existingValue: unknown, pulledValue: unknown): unknown {
  if (!isPlainObject(existingValue) || !isPlainObject(pulledValue)) {
    return cloneValue(pulledValue);
  }
  const mergedObject: Record<string, unknown> = { ...existingValue };
  Object.entries(pulledValue).forEach(([field, pulledFieldValue]) => {
    if (pulledFieldValue === undefined) {
      return;
    }
    mergedObject[field] = mergePulledObjectValue(mergedObject[field], pulledFieldValue);
  });
  return mergedObject;
}

/**
 * Merge a freshly pulled configuration into an existing transcend.yml instead of replacing it.
 *
 * Sections that were not pulled keep their repo values untouched. In pulled keyed sections
 * (data flows, cookies, consent sites, purposes, partitions), rows merge by natural identity:
 * rows that only exist in git are kept, rows that only exist in the pull are added, and rows in
 * both are updated from the pull — except curation fields (`owners`, `teams`, `attributes`),
 * which the repo row keeps. Consent sites follow the stricter contract from the airgap dogfood
 * cron: the repo row wins every field and the pull only fills fields the repo row does not set,
 * so team/owner labels in git are never overwritten by a pull. Empty `owners`/`teams` arrays
 * count as unset on both sides. Object sections (`consent-manager`, `privacy-center`) merge
 * recursively field by field; any other pulled section (unkeyed lists) replaces the repo
 * section, matching a plain pull for that section.
 *
 * @param existing - The transcend.yml currently on disk
 * @param pulled - The configuration just pulled from the API
 * @returns The merged input, ready to serialize back to the existing file
 */
export function mergePulledTranscendInput(
  existing: TranscendInput,
  pulled: TranscendInput,
): TranscendInput {
  const merged: Record<string, unknown> = cloneValue(existing) as Record<string, unknown>;

  Object.entries(pulled).forEach(([section, pulledSectionValue]) => {
    if (pulledSectionValue === undefined) {
      return;
    }
    const rowKeyFn = TRANSCEND_INPUT_ROW_KEYS[section];
    if (rowKeyFn === undefined || !Array.isArray(pulledSectionValue)) {
      // Object sections deep-merge field by field; unkeyed array sections replace, as in a plain pull
      merged[section] =
        isPlainObject(pulledSectionValue) && isPlainObject(merged[section])
          ? mergePulledObjectValue(merged[section], pulledSectionValue)
          : cloneValue(pulledSectionValue);
      return;
    }

    const existingRows = (merged[section] as Record<string, unknown>[] | undefined) ?? [];
    const existingRowByKey = new Map<string, Record<string, unknown>>();
    existingRows.forEach((row) => {
      const rowKey = rowKeyFn(row);
      if (rowKey !== undefined) {
        existingRowByKey.set(rowKey, row);
      }
    });

    (pulledSectionValue as Record<string, unknown>[]).forEach((pulledRow) => {
      const rowKey = rowKeyFn(pulledRow);
      const existingRow = rowKey !== undefined ? existingRowByKey.get(rowKey) : undefined;
      if (existingRow === undefined) {
        const appendedRow = cloneValue(pulledRow);
        if (section === 'consent-sites' && typeof appendedRow.host === 'string') {
          appendedRow.host = appendedRow.host.trim();
        }
        existingRows.push(appendedRow);
        if (rowKey !== undefined) {
          existingRowByKey.set(rowKey, appendedRow);
        }
        return;
      }
      if (section === 'consent-sites') {
        // The repo row wins; the pull only fills fields the repo row does not set
        // (empty owners/teams count as unset, so pulled values can fill them)
        Object.entries(pulledRow).forEach(([field, pulledValue]) => {
          if (
            pulledValue !== undefined &&
            (existingRow[field] === undefined || isEmptyOwnersOrTeams(field, existingRow[field]))
          ) {
            existingRow[field] = cloneValue(pulledValue);
          }
        });
        return;
      }
      // The pull wins, except curation fields the repo row already carries
      const mergedRow: Record<string, unknown> = { ...existingRow, ...cloneValue(pulledRow) };
      PULLED_ROW_PRESERVED_FIELDS.forEach((field) => {
        if (existingRow[field] !== undefined && !isEmptyOwnersOrTeams(field, existingRow[field])) {
          mergedRow[field] = existingRow[field];
        }
      });
      existingRows[existingRows.indexOf(existingRow)] = mergedRow;
      if (rowKey !== undefined) {
        existingRowByKey.set(rowKey, mergedRow);
      }
    });
    merged[section] = existingRows;
  });

  return normalizeTranscendInput(merged as TranscendInput);
}
