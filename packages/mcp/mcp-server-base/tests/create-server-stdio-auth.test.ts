import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthCredentials } from '../src/auth.js';
import { createMCPServer, type CreateClientsArgs } from '../src/server/create-server.js';

const connect = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock('../src/server/resolve-graphql-url.js', () => ({
  resolveMcpGraphqlUrl: vi.fn().mockResolvedValue('https://api.transcend.io'),
}));

vi.mock('../src/server/build-server.js', () => ({
  buildMcpServer: vi.fn(() => ({
    connect,
  })),
}));

vi.mock('@modelcontextprotocol/sdk/server/stdio.js', () => ({
  StdioServerTransport: vi.fn(),
}));

describe.sequential('createMCPServer stdio optional startup auth', () => {
  const originalApiKey = process.env.TRANSCEND_API_KEY;

  beforeEach(() => {
    connect.mockClear();
    delete process.env.TRANSCEND_API_KEY;
  });

  afterEach(() => {
    if (originalApiKey === undefined) delete process.env.TRANSCEND_API_KEY;
    else process.env.TRANSCEND_API_KEY = originalApiKey;
  });

  async function bootDocsLikeServer(): Promise<AuthCredentials | null> {
    let capturedAuth: AuthCredentials | null | undefined;
    await createMCPServer({
      name: 'test-stdio-auth',
      version: '0.0.0-test',
      requireStartupAuth: false,
      oauthScopes: [],
      getTools: () => [],
      createClients: (args: CreateClientsArgs) => {
        capturedAuth = args.auth;
        return {
          graphql: {},
          rest: {},
          dashboardUrl: 'https://app.transcend.io',
        } as never;
      },
    });
    expect(capturedAuth).toBeDefined();
    return capturedAuth ?? null;
  }

  it('passes API key credentials to createClients when TRANSCEND_API_KEY is set', async () => {
    process.env.TRANSCEND_API_KEY = 'stdio-api-key';

    const auth = await bootDocsLikeServer();

    expect(auth).toEqual({ type: 'apiKey', apiKey: 'stdio-api-key' });
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('passes null auth when no credentials are configured', async () => {
    const auth = await bootDocsLikeServer();

    expect(auth).toBeNull();
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('runs a login command instead of starting the server', async () => {
    const originalArgv = process.argv;
    const originalExitCode = process.exitCode;
    process.argv = [...originalArgv.slice(0, 2), 'status'];
    vi.stubEnv('TRANSCEND_MCP_CREDENTIAL_STORE', 'memory');
    const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const getTools = vi.fn(() => []);
    try {
      await createMCPServer({
        name: 'test-stdio-auth',
        version: '0.0.0-test',
        oauthScopes: [],
        getTools,
      });

      expect(stdout.mock.calls.map(([line]) => line)).toEqual([
        'Credential store: memory (process memory (not saved))\n',
        'Not signed in.\n',
      ]);
      expect(process.exitCode).toBe(0);
      expect(getTools).not.toHaveBeenCalled();
      expect(connect).not.toHaveBeenCalled();
    } finally {
      stdout.mockRestore();
      process.argv = originalArgv;
      process.exitCode = originalExitCode;
      vi.unstubAllEnvs();
    }
  });
});
