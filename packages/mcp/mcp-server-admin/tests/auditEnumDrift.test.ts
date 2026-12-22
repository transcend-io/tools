import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AuditEventCode,
  AuditTrailProductScopeId,
  auditTrailProductScopeIdFromGraphQL,
  auditTrailProductScopeIdToGraphQL,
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
    const graphqlValues = Object.values(AuditTrailProductScopeId).map(
      auditTrailProductScopeIdToGraphQL,
    );
    expect([...graphqlValues].sort()).toEqual(graphqlEnumValues('AuditTrailProductScopeId').sort());
  });

  it('round-trips every slug through a unique GraphQL value', () => {
    const slugs = Object.values(AuditTrailProductScopeId);
    const graphqlValues = slugs.map(auditTrailProductScopeIdToGraphQL);
    expect(new Set(graphqlValues).size).toBe(graphqlValues.length);
    for (const slug of slugs) {
      expect(auditTrailProductScopeIdFromGraphQL(auditTrailProductScopeIdToGraphQL(slug))).toBe(
        slug,
      );
    }
  });
});
