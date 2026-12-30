import type { GraphQLClient } from 'graphql-request';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const request = vi.fn();
const rawRequest = vi.fn();
const client = { request, rawRequest } as unknown as GraphQLClient;

const { assumeRole, loginUser } = await import('../loginUser.js');

/** Build a raw response whose `set-cookie` header is combined the way fetch combines it */
function rawResponse(data: unknown, setCookie: string | null): unknown {
  return { data, headers: { get: () => setCookie } };
}

beforeEach(() => {
  request.mockReset();
  rawRequest.mockReset();
  request.mockResolvedValue({
    determineLoginMethod: {
      loginMethod: { email: 'user@example.com', sombraPublicKey: 'public-key' },
    },
  });
});

describe('loginUser', () => {
  it('returns only name=value pairs when the response sets several cookies', async () => {
    rawRequest.mockResolvedValue(
      rawResponse(
        { login: { user: { roles: [] } } },
        'device=d1; Path=/; Expires=Wed, 30 Dec 2027 10:00:00 GMT; HttpOnly, laravel_session=s1; Path=/; Secure',
      ),
    );

    const { loginCookie } = await loginUser(client, {
      email: 'user@example.com',
      password: 'password',
    });

    expect(loginCookie).toBe('device=d1; laravel_session=s1');
  });

  it('throws when the response sets no session cookie', async () => {
    rawRequest.mockResolvedValue(rawResponse({ login: { user: { roles: [] } } }, null));

    await expect(
      loginUser(client, { email: 'user@example.com', password: 'password' }),
    ).rejects.toThrow('Failed to get login cookie in response');
  });
});

describe('assumeRole', () => {
  it('returns the session of the assumed role and keeps the other cookies', async () => {
    rawRequest.mockResolvedValue(
      rawResponse({ assumeRole: { clientMutationId: null } }, 'laravel_session=s2; Path=/; Secure'),
    );

    const { loginCookie } = await assumeRole(client, {
      email: 'user@example.com',
      roleId: 'role-2',
      loginCookie: 'device=d1; laravel_session=s1',
    });

    expect(loginCookie).toBe('device=d1; laravel_session=s2');
  });

  it('looks up the login method of the assumed role', async () => {
    rawRequest.mockResolvedValue(rawResponse({ assumeRole: { clientMutationId: null } }, null));

    await assumeRole(client, { email: 'user@example.com', roleId: 'role-2' });

    const [document, variables] = request.mock.calls[0]!;
    expect(document).toContain('userId: $userId');
    expect(variables).toEqual({ email: 'user@example.com', userId: 'role-2' });
  });
});
