import { ScopeName } from '@transcend-io/privacy-types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  assumeRole: vi.fn(),
  buildTranscendGraphQLClientGeneric: vi.fn(),
  createApiKey: vi.fn(),
  deleteApiKey: vi.fn(),
  fetchAllApiKeys: vi.fn(),
  loginUser: vi.fn(),
}));

vi.mock('@transcend-io/sdk', () => sdk);
vi.mock('../../../logger.js', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

const { generateCrossAccountApiKeys } = await import('../generateCrossAccountApiKeys.js');

const ROLES = ['one', 'two'].map((name) => ({
  id: `role-${name}`,
  organization: { id: `org-${name}`, name, uri: name },
}));

describe('generateCrossAccountApiKeys', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('creates each API key with the session of the assumed role', async () => {
    let cookie = '';
    sdk.buildTranscendGraphQLClientGeneric.mockReturnValue({
      setHeader: (_name: string, value: string) => {
        cookie = value;
      },
    });
    sdk.loginUser.mockResolvedValue({ roles: ROLES, loginCookie: 'laravel_session=login' });
    sdk.assumeRole.mockImplementation((_client, { roleId }: { roleId: string }) =>
      Promise.resolve({ loginCookie: `laravel_session=${roleId}` }),
    );
    sdk.fetchAllApiKeys.mockResolvedValue([]);
    const cookiesAtCreate: string[] = [];
    sdk.createApiKey.mockImplementation(() => {
      cookiesAtCreate.push(cookie);
      return Promise.resolve({ apiKey: 'key' });
    });

    const { apiKeys, errors } = await generateCrossAccountApiKeys({
      email: 'user@example.com',
      password: 'password',
      apiKeyTitle: 'title',
      scopes: [ScopeName.ViewDataMap],
    });

    expect(errors).toEqual([]);
    expect(apiKeys.map(({ organizationId }) => organizationId)).toEqual(['org-one', 'org-two']);
    expect(cookiesAtCreate).toEqual(['laravel_session=role-one', 'laravel_session=role-two']);
    expect(sdk.assumeRole.mock.calls[1]![1]).toMatchObject({
      loginCookie: 'laravel_session=role-one',
    });
  });
});
