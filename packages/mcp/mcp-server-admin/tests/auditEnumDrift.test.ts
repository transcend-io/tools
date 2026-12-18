import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AUDIT_TRAIL_PRODUCT_SCOPE_ID_BY_GRAPHQL_SCOPE,
  AuditEventCode,
  AuditTrailProductScopeId,
  AuditTrailProductScopeIdGraphQL,
} from '@transcend-io/privacy-types';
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

  it('matches the schema AuditTrailProductScopeId values', () => {
    expect([...Object.values(AuditTrailProductScopeIdGraphQL)].sort()).toEqual(
      graphqlEnumValues('AuditTrailProductScopeId').sort(),
    );
  });

  it('maps every GraphQL product scope to a unique slug', () => {
    const entries = Object.entries(AUDIT_TRAIL_PRODUCT_SCOPE_ID_BY_GRAPHQL_SCOPE);
    expect(entries.map(([graphqlValue]) => graphqlValue).sort()).toEqual(
      [...Object.values(AuditTrailProductScopeIdGraphQL)].sort(),
    );
    expect(entries.map(([, slug]) => slug).sort()).toEqual(
      [...Object.values(AuditTrailProductScopeId)].sort(),
    );
  });
});
