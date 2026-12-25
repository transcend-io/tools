import type { GraphQLClient } from 'graphql-request';
import { describe, expect, it } from 'vitest';

import { TranscendInput } from '../codecs.js';
import { TR_PULL_RESOURCE_SCOPE_MAP, TR_PUSH_RESOURCE_SCOPE_MAP } from '../constants.js';
import { TranscendPullResource } from '../enums.js';
import { pullTranscendConfiguration } from '../pullTranscendConfiguration.js';
import { syncConfigurationToTranscend } from '../syncConfigurationToTranscend.js';

const ONE_DAY_MS = 86_400_000;

/** A schedule as stored by the fake backend */
interface FakeSchedule {
  /** Schedule ID */
  id: string;
  /** Schedule title */
  title: string | null;
  /** URL scanned by the schedule */
  urlToScan: string;
  /** Browser color scheme */
  colorScheme: string;
  /** Device viewport */
  deviceType: string;
  /** Browser steps as a JSON string */
  browserSteps: string;
  /** ISO 8601 start time */
  scheduleStartAt: string;
  /** Frequency in milliseconds, as a string */
  scheduleFrequency: string;
  /** Whether runs send the GPC signal */
  useGPC: boolean;
  /** Run region */
  region: string | null;
  /** Assertions as a JSON string */
  assertions: string | null;
}

/** Variables sent to the schedule mutations */
interface ScheduleMutationVariables {
  /** Mutation input */
  input: FakeSchedule & { id?: string };
}

/**
 * Build a GraphQL client backed by an in-memory schedules table.
 *
 * @param schedules - Initial schedules
 * @param options - Options
 * @returns The fake client and the recorded mutation inputs
 */
function buildFakeClient(
  schedules: FakeSchedule[],
  options: {
    /** Make mutations fail */
    failMutation?: boolean;
  } = {},
): {
  /** The client */
  client: GraphQLClient;
  /** Inputs sent to createAuditorSchedule */
  creates: ScheduleMutationVariables['input'][];
  /** Inputs sent to updateAuditorSchedule */
  updates: ScheduleMutationVariables['input'][];
} {
  const creates: ScheduleMutationVariables['input'][] = [];
  const updates: ScheduleMutationVariables['input'][] = [];
  const request = async (document: unknown, variables: unknown): Promise<unknown> => {
    const doc = String(document);
    if (doc.includes('TranscendCliAuditorSchedules')) {
      const { first, offset } = variables as { first: number; offset: number };
      return {
        auditorSchedules: {
          totalCount: schedules.length,
          nodes: schedules.slice(offset, offset + first),
        },
      };
    }
    if (doc.includes('TranscendCliCreateAuditorSchedule')) {
      if (options.failMutation) {
        throw new Error('Client error: boom');
      }
      const { input } = variables as ScheduleMutationVariables;
      creates.push(input);
      const created: FakeSchedule = {
        ...input,
        id: `schedule-${schedules.length + 1}`,
        region: input.region ?? null,
        assertions: input.assertions ?? null,
      };
      schedules.push(created);
      return {
        createAuditorSchedule: { results: { id: created.id, title: created.title } },
      };
    }
    if (doc.includes('TranscendCliUpdateAuditorSchedule')) {
      if (options.failMutation) {
        throw new Error('Client error: boom');
      }
      const { input } = variables as ScheduleMutationVariables;
      updates.push(input);
      const existing = schedules.find((schedule) => schedule.id === input.id);
      if (existing) {
        Object.assign(existing, {
          ...input,
          region: input.region ?? null,
          assertions: input.assertions ?? null,
        });
      }
      return { updateAuditorSchedule: { schedule: { id: input.id, title: input.title } } };
    }
    throw new Error(`Unexpected GraphQL document: ${doc}`);
  };
  return { client: { request } as unknown as GraphQLClient, creates, updates };
}

/**
 * Build a fake schedule
 *
 * @param overrides - Fields to override
 * @returns A fake schedule
 */
function buildSchedule(overrides: Partial<FakeSchedule> & Pick<FakeSchedule, 'id'>): FakeSchedule {
  return {
    title: 'Existing test',
    urlToScan: 'https://example.com',
    colorScheme: 'light',
    deviceType: 'Desktop Chrome HiDPI',
    browserSteps: JSON.stringify([{ action: 'scrollRandomly' }]),
    scheduleStartAt: '2027-01-05T09:00:00.000Z',
    scheduleFrequency: String(7 * ONE_DAY_MS),
    useGPC: false,
    region: 'California',
    assertions: null,
    ...overrides,
  };
}

const pullInput = {
  dataSiloIds: [],
  integrationNames: [],
  debug: false,
  pageSize: 50,
  resources: [TranscendPullResource.WebAuditorTests],
};

describe('web-auditor-tests', () => {
  it('has a yml codec that accepts minimal and fully specified entries', () => {
    const decoded = TranscendInput.decode({
      'web-auditor-tests': [
        { title: 'Minimal', url: 'https://example.com' },
        {
          title: 'Full',
          url: 'https://example.com/pricing',
          region: 'Ireland',
          'device-type': 'iPhone 14 Pro Max',
          'color-scheme': 'dark',
          'use-gpc': true,
          'browser-steps': [
            { action: 'click', element: { buttonName: 'Reject all' } },
            { action: 'sleep', duration: 2000 },
          ],
          schedule: { 'frequency-days': 1, 'start-at': '2027-01-05T09:00:00Z' },
          assertions: {
            'max-severity': 'Low',
            'forbidden-finding-classes': ['UnexpectedCookieStored'],
            'max-failed-findings': 0,
          },
        },
      ],
    });
    expect(decoded._tag).toBe('Right');
  });

  it('rejects entries missing title or url and invalid enum values', () => {
    expect(
      TranscendInput.decode({ 'web-auditor-tests': [{ url: 'https://example.com' }] })._tag,
    ).toBe('Left');
    expect(TranscendInput.decode({ 'web-auditor-tests': [{ title: 'No url' }] })._tag).toBe('Left');
    expect(
      TranscendInput.decode({
        'web-auditor-tests': [{ title: 'Bad region', url: 'https://example.com', region: 'EU' }],
      })._tag,
    ).toBe('Left');
    expect(
      TranscendInput.decode({
        'web-auditor-tests': [
          {
            title: 'Bad severity',
            url: 'https://example.com',
            assertions: { 'max-severity': 'Severe' },
          },
        ],
      })._tag,
    ).toBe('Left');
    expect(
      TranscendInput.decode({
        'web-auditor-tests': [
          {
            title: 'Bad class',
            url: 'https://example.com',
            assertions: { 'forbidden-finding-classes': ['Nope'] },
          },
        ],
      })._tag,
    ).toBe('Left');
    expect(
      TranscendInput.decode({
        'web-auditor-tests': [
          {
            title: 'Bad schedule',
            url: 'https://example.com',
            schedule: { 'start-at': '2027-01-05T09:00:00Z' },
          },
        ],
      })._tag,
    ).toBe('Left');
  });

  it('maps the resource to the auditor scopes', () => {
    expect(TR_PULL_RESOURCE_SCOPE_MAP[TranscendPullResource.WebAuditorTests]).toEqual([
      'viewAuditorRuns',
    ]);
    expect(TR_PUSH_RESOURCE_SCOPE_MAP[TranscendPullResource.WebAuditorTests]).toEqual([
      'manageAuditor',
    ]);
  });

  it('creates new schedules and updates existing ones by title, skipping unscheduled tests', async () => {
    const existing = buildSchedule({ id: 'schedule-existing', title: 'Existing test' });
    const { client, creates, updates } = buildFakeClient([existing]);

    const result = await syncConfigurationToTranscend(
      {
        'web-auditor-tests': [
          {
            title: 'Existing test',
            url: 'https://example.com/updated',
            region: 'Ireland',
            'color-scheme': 'dark',
            'use-gpc': true,
            'browser-steps': [{ action: 'click', element: { buttonName: 'Reject all' } }],
            schedule: { 'frequency-days': 7, 'start-at': '2027-01-05T09:00:00Z' },
            assertions: {
              'max-severity': 'Low',
              'forbidden-finding-classes': ['UnexpectedCookieStored'],
              'max-failed-findings': 0,
            },
          },
          {
            title: 'Brand new test',
            url: 'https://example.com/new',
            schedule: { 'frequency-days': 1 },
          },
          { title: 'Local only', url: 'https://example.com/local' },
        ],
      },
      client,
      {},
    );

    expect(result.success).toBe(true);

    expect(updates).toHaveLength(1);
    expect(updates[0]).toMatchObject({
      id: 'schedule-existing',
      title: 'Existing test',
      urlToScan: 'https://example.com/updated',
      region: 'Ireland',
      colorScheme: 'dark',
      useGPC: true,
      scheduleFrequency: String(7 * ONE_DAY_MS),
      scheduleStartAt: '2027-01-05T09:00:00Z',
    });
    expect(JSON.parse(updates[0]!.browserSteps)).toEqual([
      { action: 'click', element: { buttonName: 'Reject all' } },
    ]);
    expect(JSON.parse(updates[0]!.assertions!)).toEqual({
      maxSeverity: 'Low',
      forbiddenFindingClasses: ['UnexpectedCookieStored'],
      maxFailedFindings: 0,
    });

    expect(creates).toHaveLength(1);
    expect(creates[0]).toMatchObject({
      title: 'Brand new test',
      urlToScan: 'https://example.com/new',
      colorScheme: 'light',
      deviceType: 'Desktop Chrome HiDPI',
      useGPC: false,
      scheduleFrequency: String(ONE_DAY_MS),
    });
    expect(creates[0]!.scheduleStartAt).toEqual(expect.any(String));
    expect(JSON.parse(creates[0]!.browserSteps)).toEqual([
      { action: 'scrollRandomly' },
      { action: 'sleep', duration: 1000 },
    ]);
    expect(creates[0]).not.toHaveProperty('assertions');
  });

  it('rejects duplicate titles before sending anything', async () => {
    const { client, creates, updates } = buildFakeClient([]);
    await expect(
      syncConfigurationToTranscend(
        {
          'web-auditor-tests': [
            {
              title: 'Dup',
              url: 'https://example.com/one',
              schedule: { 'frequency-days': 1 },
            },
            {
              title: 'Dup',
              url: 'https://example.com/two',
              schedule: { 'frequency-days': 1 },
            },
          ],
        },
        client,
        {},
      ),
    ).rejects.toThrow(/non-unique titles/);
    expect(creates).toHaveLength(0);
    expect(updates).toHaveLength(0);
  });

  it('reports an error instead of throwing when a mutation fails', async () => {
    const { client } = buildFakeClient([], { failMutation: true });

    const result = await syncConfigurationToTranscend(
      {
        'web-auditor-tests': [
          {
            title: 'Will fail',
            url: 'https://example.com',
            schedule: { 'frequency-days': 1 },
          },
        ],
      },
      client,
      {},
    );

    expect(result.success).toBe(false);
    expect(result.errors).toEqual([
      {
        resource: 'web-auditor-tests',
        item: undefined,
        message: 'Failed to sync Web Auditor tests',
      },
    ]);
  });

  it('pulls only titled schedules, converting frequency, steps, and assertions', async () => {
    const { client } = buildFakeClient([
      buildSchedule({
        id: 'schedule-full',
        title: 'Full test',
        urlToScan: 'https://example.com/pricing',
        colorScheme: 'dark',
        deviceType: 'iPhone 14 Pro Max',
        browserSteps: JSON.stringify([
          { action: 'click', element: { buttonName: 'Reject all' } },
          { action: 'sleep', duration: 2000 },
        ]),
        useGPC: true,
        region: 'Ireland',
        assertions: JSON.stringify({
          maxSeverity: 'Medium',
          forbiddenFindingClasses: ['UnexpectedDataFlow'],
          maxFailedFindings: 3,
        }),
      }),
      buildSchedule({ id: 'schedule-untitled', title: null }),
      buildSchedule({
        id: 'schedule-bare',
        title: 'Bare test',
        browserSteps: 'not json',
        region: null,
      }),
    ]);

    const result = await pullTranscendConfiguration(client, pullInput);

    expect(result['web-auditor-tests']).toEqual([
      {
        title: 'Bare test',
        url: 'https://example.com',
        region: undefined,
        'device-type': 'Desktop Chrome HiDPI',
        'color-scheme': 'light',
        'use-gpc': false,
        'browser-steps': undefined,
        schedule: { 'frequency-days': 7, 'start-at': '2027-01-05T09:00:00.000Z' },
        assertions: undefined,
      },
      {
        title: 'Full test',
        url: 'https://example.com/pricing',
        region: 'Ireland',
        'device-type': 'iPhone 14 Pro Max',
        'color-scheme': 'dark',
        'use-gpc': true,
        'browser-steps': [
          { action: 'click', element: { buttonName: 'Reject all' } },
          { action: 'sleep', duration: 2000 },
        ],
        schedule: { 'frequency-days': 7, 'start-at': '2027-01-05T09:00:00.000Z' },
        assertions: {
          'max-severity': 'Medium',
          'forbidden-finding-classes': ['UnexpectedDataFlow'],
          'max-failed-findings': 3,
        },
      },
    ]);
  });

  it('does not send scheduleStartAt on update when YAML omits start-at', async () => {
    const existing = buildSchedule({
      id: 'schedule-existing',
      title: 'Existing test',
      scheduleStartAt: '2027-01-05T09:00:00.000Z',
    });
    const { client, updates } = buildFakeClient([existing]);

    const result = await syncConfigurationToTranscend(
      {
        'web-auditor-tests': [
          {
            title: 'Existing test',
            url: 'https://example.com/updated',
            schedule: { 'frequency-days': 7 },
          },
        ],
      },
      client,
      {},
    );

    expect(result.success).toBe(true);
    expect(updates).toHaveLength(1);
    expect(updates[0]).not.toHaveProperty('scheduleStartAt');
    expect(updates[0]).toMatchObject({
      id: 'schedule-existing',
      urlToScan: 'https://example.com/updated',
      scheduleFrequency: String(7 * ONE_DAY_MS),
    });
  });

  it('clears stored assertions on update when YAML omits assertions', async () => {
    const existing = buildSchedule({
      id: 'schedule-existing',
      title: 'Existing test',
      assertions: JSON.stringify({
        maxSeverity: 'Low',
        forbiddenFindingClasses: ['UnexpectedCookieStored'],
      }),
    });
    const { client, updates } = buildFakeClient([existing]);

    const result = await syncConfigurationToTranscend(
      {
        'web-auditor-tests': [
          {
            title: 'Existing test',
            url: 'https://example.com',
            schedule: { 'frequency-days': 7, 'start-at': '2027-01-05T09:00:00Z' },
          },
        ],
      },
      client,
      {},
    );

    expect(result.success).toBe(true);
    expect(updates).toHaveLength(1);
    expect(JSON.parse(updates[0]!.assertions!)).toEqual({});
  });

  it('keeps a pulled test intact on a pull then push round trip', async () => {
    const source = buildFakeClient([
      buildSchedule({
        id: 'schedule-full',
        title: 'Full test',
        urlToScan: 'https://example.com/pricing',
        browserSteps: JSON.stringify([{ action: 'sleep', duration: 500 }]),
        assertions: JSON.stringify({ maxSeverity: 'Low', maxFailedFindings: 0 }),
      }),
    ]);
    const pulled = await pullTranscendConfiguration(source.client, pullInput);

    const target = buildFakeClient([]);
    const syncResult = await syncConfigurationToTranscend(pulled, target.client, {});
    expect(syncResult.success).toBe(true);

    const repulled = await pullTranscendConfiguration(target.client, pullInput);
    expect(repulled['web-auditor-tests']).toEqual(pulled['web-auditor-tests']);
  });
});
