// Inventory row shapes: type-only imports from @transcend-io/sdk (Node SDK is not Sombra-runtime-safe).
import type { CustomFunction } from '@transcend-io/custom-function-types';
import { RetentionType } from '@transcend-io/privacy-types';
import type { ProcessingActivity, SubDataPoint } from '@transcend-io/sdk';

/** Subset of inventory rows returned by the enforcement GraphQL query. */
type FieldRetentionRow = Pick<SubDataPoint, 'name' | 'retentionType' | 'retentionPeriod'> & {
  dataPoint?: { name?: string | null } | null;
};

type ProcessingActivityRetentionRow = Pick<
  ProcessingActivity,
  'title' | 'retentionType' | 'retentionPeriod'
>;

type GraphqlRetentionInventory = {
  data?: {
    subDataPoints?: { nodes?: FieldRetentionRow[] };
    processingActivities?: { nodes?: ProcessingActivityRetentionRow[] };
  };
};

type EnforceableRule =
  | {
      kind: 'field';
      fieldName: string;
      dataPointName?: string;
      retentionPeriodDays: number;
    }
  | {
      kind: 'processing_activity';
      title: string;
      retentionPeriodDays: number;
    };

const INVENTORY_RETENTION_QUERY = `
  query RetentionEnforcementInventory($first: Int!) {
    subDataPoints(first: $first, useMaster: false) {
      nodes {
        name
        retentionType
        retentionPeriod
        dataPoint {
          name
        }
      }
    }
    processingActivities(first: $first, useMaster: false) {
      nodes {
        title
        retentionType
        retentionPeriod
      }
    }
  }
`;

/**
 * Load STATED_PERIOD rules from inventory (field sub-datapoints and processing activities).
 */
async function fetchRetentionRulesFromInventory(
  sdk: CustomFunction.SDK,
): Promise<EnforceableRule[]> {
  const response = await sdk.fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: INVENTORY_RETENTION_QUERY,
      variables: { first: 250 },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Failed to load inventory retention rules: status=${response.status} body=${body}`,
    );
  }

  const payload = (await response.json()) as GraphqlRetentionInventory;
  const rules: EnforceableRule[] = [];

  for (const node of payload.data?.subDataPoints?.nodes ?? []) {
    if (node.retentionType !== RetentionType.StatedPeriod || node.retentionPeriod == null) {
      continue;
    }
    rules.push({
      kind: 'field',
      fieldName: node.name,
      dataPointName: node.dataPoint?.name ?? undefined,
      retentionPeriodDays: node.retentionPeriod,
    });
  }

  for (const node of payload.data?.processingActivities?.nodes ?? []) {
    if (node.retentionType !== RetentionType.StatedPeriod || node.retentionPeriod == null) {
      continue;
    }
    rules.push({
      kind: 'processing_activity',
      title: node.title,
      retentionPeriodDays: node.retentionPeriod,
    });
  }

  return rules;
}

// deno-lint-ignore require-await
export default async function handler({
  environment,
  sdk,
}: CustomFunction.GeneralArgument): Promise<void> {
  const dryRun = environment.DRY_RUN === 'true';
  const rules = await fetchRetentionRulesFromInventory(sdk);

  for (const rule of rules) {
    const label =
      rule.kind === 'field' ? `${rule.dataPointName ?? '?'}.${rule.fieldName}` : rule.title;
    const cutoffMs = Date.now() - rule.retentionPeriodDays * 86_400_000;
    // oxlint-disable-next-line eslint(no-console) -- scheduled job audit log
    console.info(
      JSON.stringify({
        event: 'retention_batch',
        dryRun,
        ruleKind: rule.kind,
        target: label,
        retentionPeriodDays: rule.retentionPeriodDays,
        cutoffIso: new Date(cutoffMs).toISOString(),
      }),
    );
    if (dryRun) {
      continue;
    }
    // Customer-specific: delete or anonymize rows older than cutoffMs for this inventory rule.
  }
}
