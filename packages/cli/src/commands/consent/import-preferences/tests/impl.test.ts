import { Readable } from 'node:stream';

import { PreferenceImportValidationIssueCode } from '@transcend-io/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildContextForTest } from '../../../../lib/tests/helpers/buildContextForTest.js';
import {
  importPreferences,
  PreferenceImportStatus,
  type ImportPreferencesCommandFlags,
  type ImportPreferencesDeps,
} from '../impl.js';

const validConfig = {
  partition: 'us',
  columnToIdentifier: {
    email_col: { name: 'email', isUniqueOnPreferenceStore: true },
  },
  columnToPurposeName: {
    marketing_col: {
      purpose: 'Marketing',
      preference: null,
      valueMapping: { true: true, false: false },
    },
  },
  skipWorkflowTriggers: true,
};

const validCsv = 'email_col,marketing_col\na@example.com,true\nb@example.com,false\n';

/**
 * Build a JSON fetch response.
 *
 * @param body - Response body
 * @param status - HTTP status
 * @returns Fetch response
 */
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Build a CSV with the mapped columns and a row count.
 *
 * @param rowCount - Data rows to generate
 * @param marketingValue - Value for the purpose column on every row
 * @returns CSV text
 */
function buildCsv(rowCount: number, marketingValue = 'true'): string {
  const lines = ['email_col,marketing_col'];
  for (let index = 0; index < rowCount; index += 1) {
    lines.push(`person${index}@example.com,${marketingValue}`);
  }
  return `${lines.join('\n')}\n`;
}

interface FakeFetchOptions {
  /** Needs-input answer for part uploads */
  needsInput?: boolean;
  /** Complete response status */
  completeStatus?: string;
  /** Fail the first part upload with a 500 */
  failFirstPartWith500?: boolean;
  /** Fail Sombra URL resolution */
  failSombraResolve?: boolean;
  /** Status poll sequence for GET status calls */
  statusSequence?: string[];
}

/**
 * Build the injected deps plus call recorders for one test.
 *
 * @param options - CSV, config bytes, size, and server behavior
 * @returns Deps and recorders
 */
function buildDeps(options: {
  csv?: string;
  configJson?: string;
  byteSize?: number;
  server?: FakeFetchOptions;
}) {
  const csv = options.csv ?? validCsv;
  const server = options.server ?? {};
  const writes = new Map<string, string>();
  const sleepFn = vi.fn(async () => undefined);
  const resolveSombraBaseUrl = vi.fn(async () => {
    if (server.failSombraResolve) {
      throw new Error('no sombra configured');
    }
    return 'https://sombra.example.com';
  });
  let partAttempts = 0;
  let statusIndex = 0;

  const fetchImpl = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (method === 'POST' && url.endsWith('/v1/preference-imports')) {
        return jsonResponse(
          { importId: 'import-1', status: PreferenceImportStatus.Uploading, partition: 'us' },
          201,
        );
      }
      if (url.includes('/v1/preference-import/part')) {
        partAttempts += 1;
        if (server.failFirstPartWith500 && partAttempts === 1) {
          return new Response('boom', { status: 500 });
        }
        const partNumber = Number(
          (init?.headers as Record<string, string>)['x-transcend-part-number'],
        );
        return jsonResponse({
          importId: 'import-1',
          partNumber,
          rowCount: 0,
          validationSummary: { issueCount: 0 },
          needsInput: server.needsInput ?? false,
        });
      }
      if (method === 'POST' && url.endsWith('/complete')) {
        return jsonResponse({ status: server.completeStatus ?? PreferenceImportStatus.Ready });
      }
      if (method === 'GET') {
        const sequence = server.statusSequence ?? [PreferenceImportStatus.Completed];
        const status = sequence[Math.min(statusIndex, sequence.length - 1)]!;
        statusIndex += 1;
        return jsonResponse({
          status,
          partCount: 1,
          totalRows: 2,
          succeededRows: status === PreferenceImportStatus.Completed ? 2 : 0,
          failedRows: 0,
          skippedRows: 0,
        });
      }
      return jsonResponse({ message: 'unexpected url' }, 404);
    },
  );

  const deps: Partial<ImportPreferencesDeps> = {
    fetchFn: fetchImpl as unknown as typeof fetch,
    sleepFn,
    resolveSombraBaseUrl,
    readFile: vi.fn(async () => options.configJson ?? JSON.stringify(validConfig)),
    writeFile: vi.fn(async (filePath: string, contents: string) => {
      writes.set(filePath, contents);
    }),
    createReadStream: vi.fn(() => Readable.from([csv])),
    statFile: vi.fn(async () => ({ size: options.byteSize ?? csv.length })),
  };

  return { deps, fetchImpl, sleepFn, resolveSombraBaseUrl, writes };
}

describe('importPreferences', () => {
  const ctx = buildContextForTest({ env: { DEVELOPMENT_MODE_VALIDATE_ONLY: 'false' } });
  const baseFlags: ImportPreferencesCommandFlags = {
    auth: 'test-key',
    transcendUrl: 'https://api.example.com',
    file: 'preferences.csv',
    configFile: 'import-config.json',
    dryRun: false,
    wait: false,
    pollIntervalSeconds: 10,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    ctx.reset();
  });

  it('dry run valid writes a report and makes no network calls', async () => {
    const { deps, fetchImpl, resolveSombraBaseUrl, writes } = buildDeps({});

    await importPreferences.call(ctx, { ...baseFlags, dryRun: true }, deps);

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(resolveSombraBaseUrl).not.toHaveBeenCalled();
    const reportPath = [...writes.keys()][0]!;
    expect(reportPath.endsWith('preference-import-report.json')).toBe(true);
    const report = JSON.parse(writes.get(reportPath)!) as {
      valid: boolean;
      profile: { rowCount: number };
      validation: { issueCount: number };
    };
    expect(report.valid).toBe(true);
    expect(report.profile.rowCount).toBe(2);
    expect(report.validation.issueCount).toBe(0);
    expect(ctx.exit).not.toHaveBeenCalled();
  });

  it('dry run with an unmapped value exits 2 and reports the value', async () => {
    const { deps, fetchImpl, writes } = buildDeps({
      csv: 'email_col,marketing_col\na@example.com,maybe\n',
    });

    await expect(
      importPreferences.call(ctx, { ...baseFlags, dryRun: true }, deps),
    ).rejects.toMatchObject({ code: 2 });

    expect(fetchImpl).not.toHaveBeenCalled();
    const report = JSON.parse([...writes.values()][0]!) as {
      valid: boolean;
      validation: { issueCount: number; unmappedValues: { column: string; value: string }[] };
    };
    expect(report.valid).toBe(false);
    expect(report.validation.issueCount).toBe(1);
    expect(report.validation.unmappedValues).toEqual([{ column: 'marketing_col', value: 'maybe' }]);
  });

  it('dry run with only a header reports missing and unmapped columns', async () => {
    const { deps, fetchImpl, writes } = buildDeps({ csv: 'other_col\n' });

    await expect(
      importPreferences.call(ctx, { ...baseFlags, dryRun: true }, deps),
    ).rejects.toMatchObject({ code: 2 });

    expect(fetchImpl).not.toHaveBeenCalled();
    const report = JSON.parse([...writes.values()][0]!) as {
      valid: boolean;
      validation: { issueCount: number; byCode: Record<string, number> };
    };
    expect(report.valid).toBe(false);
    expect(report.validation.issueCount).toBe(3);
    expect(report.validation.byCode).toEqual({
      [PreferenceImportValidationIssueCode.MissingIdentifier]: 1,
      [PreferenceImportValidationIssueCode.MissingColumn]: 1,
      [PreferenceImportValidationIssueCode.UnmappedColumn]: 1,
    });
  });

  it('config file without skipWorkflowTriggers exits 2 before any network call', async () => {
    const withoutFlag: Record<string, unknown> = { ...validConfig };
    delete withoutFlag.skipWorkflowTriggers;
    const { deps, fetchImpl } = buildDeps({ configJson: JSON.stringify(withoutFlag) });

    await expect(importPreferences.call(ctx, baseFlags, deps)).rejects.toMatchObject({
      code: 2,
    });

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(ctx.stderr).toContain('skipWorkflowTriggers');
  });

  it('file over 5 GiB exits 2 before any network call', async () => {
    const { deps, fetchImpl } = buildDeps({ byteSize: 5 * 1024 * 1024 * 1024 + 1 });

    await expect(importPreferences.call(ctx, baseFlags, deps)).rejects.toMatchObject({
      code: 2,
    });

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(ctx.stderr).toContain('5 GiB');
  });

  it('live run creates once, posts sequenced parts with headers, then completes', async () => {
    const csv = buildCsv(5001);
    const { deps, fetchImpl, resolveSombraBaseUrl } = buildDeps({ csv });

    await importPreferences.call(ctx, baseFlags, deps);

    expect(resolveSombraBaseUrl).toHaveBeenCalledTimes(1);

    const calls = fetchImpl.mock.calls.map(([input, init]) => ({
      url: String(input),
      init: init as RequestInit | undefined,
    }));
    expect(calls.map((call) => `${call.init?.method ?? 'GET'} ${call.url}`)).toEqual([
      'POST https://api.example.com/v1/preference-imports',
      'POST https://sombra.example.com/v1/preference-import/part',
      'POST https://sombra.example.com/v1/preference-import/part',
      'POST https://api.example.com/v1/preference-imports/import-1/complete',
    ]);

    const createBody = JSON.parse(String(calls[0]!.init?.body)) as Record<string, unknown>;
    expect(createBody.fileName).toBe('preferences.csv');
    expect(createBody.byteSize).toBe(csv.length);
    expect(createBody.source).toBe('cli');
    expect(createBody.config).toEqual(validConfig);
    expect(createBody.configId).toBeUndefined();
    expect((calls[0]!.init?.headers as Record<string, string>).Authorization).toBe(
      'Bearer test-key',
    );

    const firstPartHeaders = calls[1]!.init?.headers as Record<string, string>;
    expect(firstPartHeaders['x-transcend-import-id']).toBe('import-1');
    expect(firstPartHeaders['x-transcend-part-number']).toBe('1');
    expect((calls[2]!.init?.headers as Record<string, string>)['x-transcend-part-number']).toBe(
      '2',
    );
    const firstPartBody = String(calls[1]!.init?.body);
    expect(firstPartBody.startsWith('email_col,marketing_col\n')).toBe(true);
    expect(firstPartBody.split('\n')).toHaveLength(5002);
    expect(String(calls[2]!.init?.body).split('\n')).toHaveLength(3);
    expect(ctx.exit).not.toHaveBeenCalled();
  });

  it('sombra URL resolution failure exits 2 before creating the import', async () => {
    const { deps, fetchImpl, resolveSombraBaseUrl } = buildDeps({
      server: { failSombraResolve: true },
    });

    await expect(importPreferences.call(ctx, baseFlags, deps)).rejects.toMatchObject({
      code: 2,
    });

    expect(resolveSombraBaseUrl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(ctx.stderr).toContain('no sombra configured');
  });

  it('live run with configId sends the saved config id and skips local validation', async () => {
    const { deps, fetchImpl } = buildDeps({});

    await importPreferences.call(
      ctx,
      { ...baseFlags, configFile: undefined, configId: 'config-9' },
      deps,
    );

    const createBody = JSON.parse(String(fetchImpl.mock.calls[0]![1]?.body)) as Record<
      string,
      unknown
    >;
    expect(createBody.configId).toBe('config-9');
    expect(createBody.config).toBeUndefined();
    expect(ctx.stderr).toContain('Skipping local validation');
  });

  it('needs input still uploads every part, completes, exits 2, and prints the import id', async () => {
    const { deps, fetchImpl, writes } = buildDeps({
      csv: buildCsv(5001),
      server: { needsInput: true, completeStatus: PreferenceImportStatus.NeedsInput },
    });

    await expect(importPreferences.call(ctx, baseFlags, deps)).rejects.toMatchObject({
      code: 2,
    });

    const urls = fetchImpl.mock.calls.map(([input]) => String(input));
    expect(urls.filter((url) => url.includes('/part'))).toHaveLength(2);
    expect(urls.some((url) => url.endsWith('/complete'))).toBe(true);
    expect(`${ctx.stdout}${ctx.stderr}`).toContain('import-1');
    expect([...writes.keys()][0]).toContain('preference-import-report.json');
  });

  it('part upload 500 is retried once and then succeeds', async () => {
    const { deps, fetchImpl, sleepFn } = buildDeps({
      server: { failFirstPartWith500: true },
    });

    await importPreferences.call(ctx, baseFlags, deps);

    const partCalls = fetchImpl.mock.calls.filter(([input]) => String(input).includes('/part'));
    expect(partCalls).toHaveLength(2);
    expect(sleepFn).toHaveBeenCalledTimes(1);
    expect(sleepFn).toHaveBeenCalledWith(1000);
    expect(ctx.exit).not.toHaveBeenCalled();
  });

  it('wait polls until Completed and exits 0', async () => {
    const { deps, sleepFn } = buildDeps({
      server: {
        statusSequence: [PreferenceImportStatus.Processing, PreferenceImportStatus.Completed],
      },
    });

    await importPreferences.call(ctx, { ...baseFlags, wait: true }, deps);

    expect(sleepFn).toHaveBeenCalledWith(10_000);
    expect(`${ctx.stdout}${ctx.stderr}`).toContain(PreferenceImportStatus.Completed);
    expect(ctx.exit).not.toHaveBeenCalled();
  });

  it('wait with CompletedWithErrors exits 4 and writes a report', async () => {
    const { deps, writes } = buildDeps({
      server: { statusSequence: [PreferenceImportStatus.CompletedWithErrors] },
    });

    await expect(
      importPreferences.call(ctx, { ...baseFlags, wait: true }, deps),
    ).rejects.toMatchObject({ code: 4 });

    expect([...writes.keys()][0]).toContain('preference-import-report.json');
  });

  it('wait timeout exits 3', async () => {
    const { deps } = buildDeps({
      server: { statusSequence: [PreferenceImportStatus.Processing] },
    });

    await expect(
      importPreferences.call(ctx, { ...baseFlags, wait: true, timeoutMinutes: 0 }, deps),
    ).rejects.toMatchObject({ code: 3 });

    expect(`${ctx.stdout}${ctx.stderr}`).toContain('Timed out waiting');
  });

  it('both configFile and configId exits 2', async () => {
    const { deps, fetchImpl } = buildDeps({});

    await expect(
      importPreferences.call(ctx, { ...baseFlags, configId: 'config-9' }, deps),
    ).rejects.toMatchObject({ code: 2 });

    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
