import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { AuditEventCode } from '@transcend-io/privacy-types';
import { buildSchema, type GraphQLEnumType } from 'graphql';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const schema = buildSchema(readFileSync(resolve(repoRoot, 'schema.graphql'), 'utf8'));

function graphqlEnumValues(typeName: string): string[] {
  const type = schema.getType(typeName) as GraphQLEnumType | undefined;
  expect(type, `schema is missing enum ${typeName}`).toBeDefined();
  return type!.getValues().map((value) => value.name);
}

describe('audit enums in @transcend-io/privacy-types', () => {
  it('matches the schema AuditEventCode values', () => {
    expect([...Object.values(AuditEventCode)].sort()).toEqual(
      graphqlEnumValues('AuditEventCode').sort(),
    );
  });
});

// No drift case for `AuditTrailProductScopeId`: its values are dashboard
// `?product=` / audit tool `product` values, not a GraphQL enum on staging.
// The `productScopes` / `transactionUuids` filters the audit tools send are
// still pending on the backend, so the staging schema has no such enum to
// match against (the refresh in this PR removed the anticipatory snapshot
// enum). Re-add a case here once staging exposes the enum.
