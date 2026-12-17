import { describe, expect, it, vi, beforeEach } from 'vitest';

import { buildContextForTest } from '../../../../lib/tests/helpers/buildContextForTest.js';
import { activate } from '../impl.js';

const buildPolicyEngineClientMock = vi.hoisted(() => vi.fn());
const resolveBundleIdByNameMock = vi.hoisted(() => vi.fn());
const resolvePolicyBundleVersionMock = vi.hoisted(() => vi.fn());

vi.mock('../../helpers/index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../helpers/index.js')>();
  return {
    ...actual,
    buildPolicyEngineClient: buildPolicyEngineClientMock,
    resolveBundleIdByName: resolveBundleIdByNameMock,
    resolvePolicyBundleVersion: resolvePolicyBundleVersionMock,
  };
});

const sampleVersion = {
  id: 'version-id',
  version: 'abc123',
  versionNumber: 1,
  sha256: 'deadbeef',
  sizeBytes: 100,
  description: null,
  createdBy: 'test-user',
  activatedAt: null,
  deactivatedAt: null,
  createdAt: '2026-06-25T00:00:00.000Z',
  updatedAt: '2026-06-25T00:00:00.000Z',
};

const sampleBundle = {
  id: 'bundle-id',
  bundleName: 'main',
  description: null,
  activeVersionId: 'version-id',
  lastActivatedAt: '2026-06-25T00:00:00.000Z',
  createdAt: '2026-06-25T00:00:00.000Z',
  updatedAt: '2026-06-25T00:00:00.000Z',
};

describe('activate', () => {
  const context = buildContextForTest({
    env: { DEVELOPMENT_MODE_VALIDATE_ONLY: 'false' },
  });

  beforeEach(() => {
    vi.clearAllMocks();
    context.reset();
  });

  it('resolves the bundle name and version label, then POSTs the activate endpoint', async () => {
    const post = vi.fn().mockReturnValue({
      json: vi.fn().mockResolvedValue({ bundle: sampleBundle, version: sampleVersion }),
    });
    buildPolicyEngineClientMock.mockReturnValue({ post });
    resolveBundleIdByNameMock.mockResolvedValue('resolved-bundle-id');
    resolvePolicyBundleVersionMock.mockResolvedValue(sampleVersion);

    await activate.call(context, {
      'remote-bundle-name': 'main',
      version: 'abc123',
      auth: 'test-key',
      'transcend-url': 'https://api.transcend.io',
      'dry-run': false,
      json: false,
    });

    expect(resolveBundleIdByNameMock).toHaveBeenCalledWith(expect.anything(), 'main');
    expect(resolvePolicyBundleVersionMock).toHaveBeenCalledWith(
      expect.anything(),
      'resolved-bundle-id',
      { version: 'abc123' },
    );
    expect(post).toHaveBeenCalledWith(
      'v1/policy-engine/policy-bundles/resolved-bundle-id/versions/version-id/activate',
      { json: {} },
    );
    expect(context.stdout).toContain('bundleName  main');
    expect(context.stdout).toContain('Policy bundle version activated.');
  });

  it('activates the latest version when --version is omitted', async () => {
    const post = vi.fn().mockReturnValue({
      json: vi.fn().mockResolvedValue({ bundle: sampleBundle, version: sampleVersion }),
    });
    buildPolicyEngineClientMock.mockReturnValue({ post });
    resolveBundleIdByNameMock.mockResolvedValue('resolved-bundle-id');
    resolvePolicyBundleVersionMock.mockResolvedValue(sampleVersion);

    await activate.call(context, {
      'remote-bundle-name': 'main',
      auth: 'test-key',
      'transcend-url': 'https://api.transcend.io',
      'dry-run': false,
      json: false,
    });

    expect(resolvePolicyBundleVersionMock).toHaveBeenCalledWith(
      expect.anything(),
      'resolved-bundle-id',
      { version: undefined },
    );
    expect(post).toHaveBeenCalled();
  });

  it('prints raw JSON when --json is set', async () => {
    const post = vi.fn().mockReturnValue({
      json: vi.fn().mockResolvedValue({ bundle: sampleBundle, version: sampleVersion }),
    });
    buildPolicyEngineClientMock.mockReturnValue({ post });
    resolveBundleIdByNameMock.mockResolvedValue('resolved-bundle-id');
    resolvePolicyBundleVersionMock.mockResolvedValue(sampleVersion);

    await activate.call(context, {
      'remote-bundle-name': 'main',
      version: 'abc123',
      auth: 'test-key',
      'transcend-url': 'https://api.transcend.io',
      'dry-run': false,
      json: true,
    });

    expect(JSON.parse(context.stdout)).toMatchObject({
      bundle: { bundleName: 'main' },
    });
    expect(context.stdout).not.toContain('Policy bundle version activated.');
  });

  it('throws a CLI-side error when the bundle name is unknown (before calling the monolith)', async () => {
    const post = vi.fn();
    buildPolicyEngineClientMock.mockReturnValue({ post });
    resolveBundleIdByNameMock.mockResolvedValue(undefined);

    await expect(
      activate.call(context, {
        'remote-bundle-name': 'missing',
        auth: 'test-key',
        'transcend-url': 'https://api.transcend.io',
        'dry-run': false,
        json: false,
      }),
    ).rejects.toThrow('Policy bundle "missing" was not found for this organization.');

    expect(post).not.toHaveBeenCalled();
    expect(resolvePolicyBundleVersionMock).not.toHaveBeenCalled();
  });

  it('sends dryRun in the request body when --dry-run is set', async () => {
    const post = vi.fn().mockReturnValue({
      json: vi.fn().mockResolvedValue({ bundle: sampleBundle, version: sampleVersion }),
    });
    buildPolicyEngineClientMock.mockReturnValue({ post });
    resolveBundleIdByNameMock.mockResolvedValue('resolved-bundle-id');
    resolvePolicyBundleVersionMock.mockResolvedValue(sampleVersion);

    await activate.call(context, {
      'remote-bundle-name': 'main',
      version: 'abc123',
      auth: 'test-key',
      'transcend-url': 'https://api.transcend.io',
      'dry-run': true,
      json: false,
    });

    expect(post).toHaveBeenCalledWith(
      'v1/policy-engine/policy-bundles/resolved-bundle-id/versions/version-id/activate',
      { json: { dryRun: true } },
    );
    expect(context.stdout).toContain('Activation validation succeeded.');
  });

  it('rewrites a 409 (already active) to a clear operator-facing message', async () => {
    const httpError = {
      response: {
        statusCode: 409,
        body: JSON.stringify({ message: 'Version is already active.' }),
      },
    };
    const post = vi.fn().mockReturnValue({
      json: vi.fn().mockRejectedValue(httpError),
    });
    buildPolicyEngineClientMock.mockReturnValue({ post });
    resolveBundleIdByNameMock.mockResolvedValue('resolved-bundle-id');
    resolvePolicyBundleVersionMock.mockResolvedValue(sampleVersion);

    await expect(
      activate.call(context, {
        'remote-bundle-name': 'main',
        version: 'abc123',
        auth: 'test-key',
        'transcend-url': 'https://api.transcend.io',
        'dry-run': false,
        json: false,
      }),
    ).rejects.toThrow('Version "abc123" of policy bundle "main" is already the active version.');
  });
});
