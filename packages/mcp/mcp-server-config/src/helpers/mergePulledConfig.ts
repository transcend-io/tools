import { ToolError } from '@transcend-io/mcp-server-base';
import { McpToolErrorCode } from '@transcend-io/privacy-types';
import {
  mergePulledTranscendInput,
  parseTranscendYaml,
  rowKeyForSection,
  serializeTranscendYaml,
  type TranscendInput,
} from '@transcend-io/sdk';

/** A row that is in the file but was not returned by the pull. Merge keeps these rows. */
export interface UnmatchedConfigRow {
  /** Section the row lives in, such as `consent-sites` */
  section: string;
  /** Identity of the row, as computed by `rowKeyForSection` (the host for consent sites) */
  identity: string;
}

/** Result of merging a pulled configuration into the text of an existing file */
export interface MergePulledConfigResult {
  /** The merged yaml text, with `<<parameters...>>` tokens restored */
  contents: string;
  /** Number of rows added per merged section */
  added: Record<string, number>;
  /** Number of existing rows changed by the pull, per merged section */
  updated: Record<string, number>;
  /** Rows in the file that the pull did not return. They are kept in the merged file. */
  unmatchedRows: UnmatchedConfigRow[];
}

/**
 * Value substituted for a `<<parameters...>>` token while a file is parsed and merged.
 * Mirrors the CLI `inventory pull --merge` implementation: the SDK merge helper works on
 * parsed objects, so token preservation and the schema check stay in the caller.
 */
function preservedParameterSentinel(name: string): string {
  return `__transcend-preserved-parameter-${name}__`;
}

/** Map every `<<parameters.name>>` token in a file to its sentinel, for `parseTranscendYaml` */
function preservedParameterVariables(contents: string): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const match of contents.matchAll(/<<parameters\.(.+?)>>/g)) {
    variables[match[1]!] = preservedParameterSentinel(match[1]!);
  }
  return variables;
}

/** Put `<<parameters...>>` tokens back where a sentinel was written */
function restorePreservedParameters(contents: string, variables: Record<string, string>): string {
  return Object.entries(variables).reduce(
    (restored, [name, sentinel]) => restored.split(sentinel).join(`<<parameters.${name}>>`),
    contents,
  );
}

/** Values for the schema check, so preserved tokens parse without real secrets */
function offlineParameterVariables(variables: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.keys(variables).map((name) => [name, 'offline-inventory-check']),
  );
}

function cloneValue<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** JSON.stringify with object keys sorted, so key order never counts as a change */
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
 * Restore `description` from the existing row onto the merged row with the same identity.
 * The SDK helper already keeps repo `owners`, `teams`, and `attributes`. A merge through
 * this tool also keeps a repo `description`, so a pull never overwrites curated text.
 */
function preserveRepoDescriptions(existing: TranscendInput, merged: TranscendInput): void {
  Object.entries(existing).forEach(([section, existingSection]) => {
    if (!Array.isArray(existingSection)) {
      return;
    }
    const rowKeyFn = rowKeyForSection(section);
    const mergedSection: unknown = merged[section as keyof TranscendInput];
    if (!rowKeyFn || !Array.isArray(mergedSection)) {
      return;
    }
    const mergedRowByKey = new Map<string, Record<string, unknown>>();
    mergedSection.forEach((row) => {
      if (!isRecord(row)) {
        return;
      }
      const key = rowKeyFn(row);
      if (key !== undefined) {
        mergedRowByKey.set(key, row);
      }
    });
    existingSection.forEach((existingRow) => {
      if (!isRecord(existingRow)) {
        return;
      }
      const existingRecord: Record<string, unknown> = existingRow;
      if (existingRecord.description === undefined) {
        return;
      }
      const key = rowKeyFn(existingRecord);
      const mergedRow = key !== undefined ? mergedRowByKey.get(key) : undefined;
      if (mergedRow) {
        mergedRow.description = cloneValue(existingRecord.description);
      }
    });
  });
}

/**
 * Union every consent-site host into `consent-manager.domains`, ports stripped, so a
 * ported host such as `localhost:5173` does not duplicate the bare `localhost` entry.
 * Mirrors `transcend inventory pull --merge`.
 */
function unionConsentSiteHostsIntoDomains(input: TranscendInput): void {
  const hosts = (input['consent-sites'] ?? []).flatMap((row) =>
    typeof row.host === 'string' ? [row.host.trim().replace(/:[0-9]+$/, '')] : [],
  );
  if (hosts.length === 0) {
    return;
  }
  const existingDomains = input['consent-manager']?.domains ?? [];
  input['consent-manager'] = {
    ...input['consent-manager'],
    domains: [...new Set([...existingDomains, ...hosts])],
  };
}

/** Count added and updated rows and collect file-only rows, per pulled list section */
function summarizeMerge(
  existing: TranscendInput,
  pulled: TranscendInput,
  merged: TranscendInput,
): Omit<MergePulledConfigResult, 'contents'> {
  const added: Record<string, number> = {};
  const updated: Record<string, number> = {};
  const unmatchedRows: UnmatchedConfigRow[] = [];

  Object.entries(pulled).forEach(([section, pulledSection]) => {
    if (!Array.isArray(pulledSection)) {
      return;
    }
    const rowKeyFn = rowKeyForSection(section);
    if (!rowKeyFn) {
      return;
    }
    const existingSection: unknown = existing[section as keyof TranscendInput];
    const existingRows = Array.isArray(existingSection) ? existingSection : [];
    const mergedSection: unknown = merged[section as keyof TranscendInput];
    const mergedRows = Array.isArray(mergedSection) ? mergedSection : [];

    const existingRowByKey = new Map<string, Record<string, unknown>>();
    existingRows.forEach((row) => {
      if (!isRecord(row)) {
        return;
      }
      const key = rowKeyFn(row);
      if (key !== undefined) {
        existingRowByKey.set(key, row);
      }
    });
    const mergedRowByKey = new Map<string, Record<string, unknown>>();
    mergedRows.forEach((row) => {
      if (!isRecord(row)) {
        return;
      }
      const key = rowKeyFn(row);
      if (key !== undefined) {
        mergedRowByKey.set(key, row);
      }
    });

    const pulledKeys = new Set<string>();
    let addedCount = 0;
    let updatedCount = 0;
    pulledSection.forEach((pulledRow) => {
      if (!isRecord(pulledRow)) {
        return;
      }
      const key = rowKeyFn(pulledRow);
      if (key === undefined) {
        addedCount += 1;
        return;
      }
      pulledKeys.add(key);
      const existingRow = existingRowByKey.get(key);
      if (!existingRow) {
        addedCount += 1;
        return;
      }
      const mergedRow = mergedRowByKey.get(key);
      if (mergedRow && stableStringify(existingRow) !== stableStringify(mergedRow)) {
        updatedCount += 1;
      }
    });
    if (addedCount > 0) {
      added[section] = addedCount;
    }
    if (updatedCount > 0) {
      updated[section] = updatedCount;
    }

    existingRowByKey.forEach((row, key) => {
      if (!pulledKeys.has(key)) {
        unmatchedRows.push({ section, identity: key });
      }
    });
  });

  return { added, updated, unmatchedRows };
}

/**
 * Merge a freshly pulled configuration into the text of an existing transcend.yml.
 *
 * Uses the SDK `mergePulledTranscendInput` helper, the same merge `transcend inventory
 * pull --merge` runs: sections that were not pulled keep their file values, rows that only
 * exist in the file are kept, new rows are added, and repo `owners`, `teams`, and
 * `attributes` win over the pull. On top of that, a repo `description` is never overwritten,
 * `<<parameters...>>` tokens in the file survive verbatim, and the merged text is
 * schema-checked before it is written. The file is rewritten from the merged object, so
 * comments are not preserved.
 *
 * @param filePath - Path of the existing file, used in error messages and schema checks
 * @param existingContents - Text of the existing yaml file
 * @param pulled - Configuration just pulled from Transcend
 * @param pullConsentSites - Whether consentSites was among the pulled resources
 * @returns The merged text and a report of what changed
 */
export function renderMergedConfigPull({
  filePath,
  existingContents,
  pulled,
  pullConsentSites,
}: {
  filePath: string;
  existingContents: string;
  pulled: TranscendInput;
  pullConsentSites: boolean;
}): MergePulledConfigResult {
  const preservedVariables = preservedParameterVariables(existingContents);

  let existing: TranscendInput;
  try {
    existing = parseTranscendYaml(existingContents, preservedVariables, filePath);
  } catch (error) {
    throw new ToolError(
      McpToolErrorCode.ValidationError,
      `Cannot merge the pull into "${filePath}" because the existing file is invalid: ${
        error instanceof Error ? error.message : String(error)
      } Fix the file, or pull without merge to overwrite it.`,
      false,
    );
  }

  const merged = mergePulledTranscendInput(existing, pulled);
  preserveRepoDescriptions(existing, merged);
  const summary = summarizeMerge(existing, pulled, merged);

  try {
    if (pullConsentSites) {
      unionConsentSiteHostsIntoDomains(merged);
    }
    const contents = restorePreservedParameters(serializeTranscendYaml(merged), preservedVariables);
    parseTranscendYaml(contents, offlineParameterVariables(preservedVariables), filePath);
    return { contents, ...summary };
  } catch (error) {
    throw new ToolError(
      McpToolErrorCode.ValidationError,
      `Cannot merge the pull into "${filePath}" because the merged result is invalid: ${
        error instanceof Error ? error.message : String(error)
      }`,
      false,
    );
  }
}
