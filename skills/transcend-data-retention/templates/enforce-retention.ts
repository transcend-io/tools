import type { CustomFunction } from '@transcend-io/custom-function-types';

type RetentionRule = {
  dataSiloId: string;
  dataPointName: string;
  fieldName: string;
  retentionPeriodDays: number;
  timestampColumn: string;
};

// deno-lint-ignore require-await
export default async function handler({
  environment,
}: CustomFunction.GeneralArgument): Promise<void> {
  const dryRun = environment.DRY_RUN === 'true';
  const rules: RetentionRule[] = JSON.parse(environment.RETENTION_RULES_JSON ?? '[]');

  for (const rule of rules) {
    const cutoffMs = Date.now() - rule.retentionPeriodDays * 86_400_000;
    console.info(
      JSON.stringify({
        event: 'retention_batch',
        dryRun,
        dataPoint: rule.dataPointName,
        field: rule.fieldName,
        cutoffIso: new Date(cutoffMs).toISOString(),
      }),
    );
    if (dryRun) {
      continue;
    }
    // Customer-specific: query rows before cutoffMs on rule.timestampColumn and delete in batches.
  }
}
