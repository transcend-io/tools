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

/**
 * Merge a freshly pulled configuration into an existing transcend.yml instead of replacing it.
 *
 * Sections that were not pulled keep their repo values untouched. In pulled keyed sections
 * (data flows, cookies, consent sites, purposes, partitions), rows merge by natural identity:
 * rows that only exist in git are kept, rows that only exist in the pull are added, and rows in
 * both are updated from the pull — except curation fields (`owners`, `teams`, `attributes`),
 * which the repo row keeps. Consent sites follow the stricter contract from the airgap dogfood
 * cron: the repo row wins every field and the pull only fills fields the repo row does not set,
 * so team/owner labels in git are never overwritten by a pull. Any other pulled section
 * replaces the repo section, matching a plain pull for that section.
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
      // Object sections merge field by field; unkeyed array sections replace, as in a plain pull
      merged[section] =
        !Array.isArray(pulledSectionValue) &&
        pulledSectionValue !== null &&
        typeof pulledSectionValue === 'object' &&
        merged[section] !== null &&
        typeof merged[section] === 'object' &&
        !Array.isArray(merged[section])
          ? { ...(merged[section] as Record<string, unknown>), ...cloneValue(pulledSectionValue) }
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
        existingRows.push(appendedRow);
        if (rowKey !== undefined) {
          existingRowByKey.set(rowKey, appendedRow);
        }
        return;
      }
      if (section === 'consent-sites') {
        // The repo row wins; the pull only fills fields the repo row does not set
        Object.entries(pulledRow).forEach(([field, pulledValue]) => {
          if (pulledValue !== undefined && existingRow[field] === undefined) {
            existingRow[field] = cloneValue(pulledValue);
          }
        });
        return;
      }
      // The pull wins, except curation fields the repo row already carries
      const mergedRow: Record<string, unknown> = { ...existingRow, ...cloneValue(pulledRow) };
      PULLED_ROW_PRESERVED_FIELDS.forEach((field) => {
        if (existingRow[field] !== undefined) {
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
