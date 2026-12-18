import { describe, expect, it } from 'vitest';

import { createMonorepoPackageDefinition, loadReferenceData } from './index.js';

describe('package root exports', () => {
  it('exports loadReferenceData from the SDK barrel', () => {
    expect(typeof loadReferenceData).toBe('function');
  });
});

describe('createMonorepoPackageDefinition', () => {
  it('creates scoped package metadata from human-readable input', () => {
    expect(createMonorepoPackageDefinition('Schema Sync', 'packages/schema-sync')).toEqual({
      directory: 'packages/schema-sync',
      displayName: 'Schema Sync',
      packageName: '@transcend-io/schema-sync',
    });
  });
});
