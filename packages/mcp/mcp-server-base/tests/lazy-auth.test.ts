import { McpToolErrorCode } from '@transcend-io/privacy-types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { McpClientCapability } from '../src/capabilities/types.js';
import { SimpleLogger } from '../src/clients/graphql/base.js';
import { ToolError } from '../src/errors.js';
import { mcpSessionContext, type McpSession } from '../src/mcp-session-context.js';
import { resetOAuthClientState } from '../src/oauth/client-registry.js';
import { setResolvedOAuthIssuer, setResolvedTranscendApiUrl } from '../src/oauth/config.js';
import {
  formatOAuthSignInLinkMessage,
  OAUTH_CALLBACK_DENIED_AGENT_MESSAGE,
  OAUTH_CALLBACK_TIMEOUT_AGENT_MESSAGE,
  OAUTH_SIGN_IN_DECLINE_COOLDOWN_MS,
  OAUTH_SIGN_IN_DECLINED_AGENT_MESSAGE,
} from '../src/oauth/constants.js';
import { createMemoryCredentialStore } from '../src/oauth/credential-store/memory-store.js';
import { TRANSCEND_MCP_EXPERIMENTAL_ENV } from '../src/oauth/env.js';
import {
  createLazyOAuth,
  ensureLazyOAuthAuth,
  getLazyOAuthCredentials,
  getStoredAuthorizationGrant,
  isLazyOAuthSessionReady,
  resetLazyOAuthState,
} from '../src/oauth/lazy-auth.js';
import * as metadata from '../src/oauth/metadata.js';
import * as oauthFlow from '../src/oauth/oauth-flow.js';
import * as requestSignInModule from '../src/oauth/request-sign-in.js';
import { SignInAbandonedError } from '../src/oauth/request-sign-in.js';
import { configureOAuthScopes, resetConfiguredOAuthScopes } from '../src/oauth/scopes.js';
import * as tokenExchange from '../src/oauth/token-exchange.js';
import * as tokenManager from '../src/oauth/token-manager.js';
import * as tokenRefresh from '../src/oauth/token-refresh.js';
import { storedTokensFromTokenResponse } from '../src/oauth/token-store.js';
import { createFakeAuthorizationServer } from './helpers/fake-authorization-server.js';

describe('ensureLazyOAuthAuth', () => {
  const logger = new SimpleLogger();
  const TEST_AUTHORIZATION_URL =
    'https://yo.com:4001/oauth/authorize?client_id=client-abc&response_type=code';
  const originalApiKey = process.env.TRANSCEND_API_KEY;
  const originalIssuer = process.env.TRANSCEND_OAUTH_ISSUER;
  const originalClientId = process.env.TRANSCEND_OAUTH_CLIENT_ID;
  const originalClientSecret = process.env.TRANSCEND_OAUTH_CLIENT_SECRET;
  const originalRedirectPort = process.env.TRANSCEND_OAUTH_REDIRECT_PORT;
  const originalCredentialStore = process.env.TRANSCEND_MCP_CREDENTIAL_STORE;
  const originalExperimental = process.env[TRANSCEND_MCP_EXPERIMENTAL_ENV];

  function enableLazyOAuthTestEnv(): void {
    process.env.TRANSCEND_OAUTH_ISSUER = 'https://yo.com:4001';
    process.env.TRANSCEND_OAUTH_CLIENT_ID = 'client-abc';
    process.env.TRANSCEND_OAUTH_CLIENT_SECRET = 'secret';
    process.env.TRANSCEND_OAUTH_REDIRECT_PORT = '4567';
    process.env.TRANSCEND_MCP_CREDENTIAL_STORE = 'memory';
    setResolvedOAuthIssuer('https://yo.com:4001');
    setResolvedTranscendApiUrl('https://yo.com:4001');
    configureOAuthScopes(['ViewRequests', 'offline_access']);
  }

  function mockAuthorizationMetadataAndExchange(): void {
    vi.spyOn(metadata, 'fetchAuthorizationServerMetadata').mockResolvedValue({
      issuer: 'https://yo.com:4001',
      authorizationEndpoint: 'https://yo.com:4001/oauth/authorize',
      tokenEndpoint: 'https://yo.com:4001/oauth/token',
      codeChallengeMethodsSupported: ['S256'],
    });
    vi.spyOn(tokenExchange, 'exchangeAuthorizationCode').mockResolvedValue(
      storedTokensFromTokenResponse({
        response: { access_token: 'access', expires_in: 3600 },
        issuer: 'https://yo.com:4001',
        clientId: 'client-abc',
      }),
    );
  }

  function enableClickToSignIn(): void {
    process.env[TRANSCEND_MCP_EXPERIMENTAL_ENV] = '1';
  }

  function mockUserAcceptedSignInPrompt(): void {
    vi.spyOn(requestSignInModule, 'requestSignIn').mockResolvedValue(
      requestSignInModule.SignInAnswer.Accepted,
    );
  }

  beforeEach(() => {
    resetLazyOAuthState();
    resetOAuthClientState();
    resetConfiguredOAuthScopes();
    vi.restoreAllMocks();
    enableClickToSignIn();
    mockUserAcceptedSignInPrompt();
    delete process.env.TRANSCEND_API_KEY;
    delete process.env.TRANSCEND_OAUTH_ISSUER;
    delete process.env.TRANSCEND_OAUTH_CLIENT_ID;
    delete process.env.TRANSCEND_OAUTH_CLIENT_SECRET;
    delete process.env.TRANSCEND_OAUTH_REDIRECT_PORT;
    delete process.env.TRANSCEND_MCP_CREDENTIAL_STORE;
  });

  afterEach(() => {
    resetLazyOAuthState();
    resetOAuthClientState();
    resetConfiguredOAuthScopes();
    if (originalApiKey === undefined) delete process.env.TRANSCEND_API_KEY;
    else process.env.TRANSCEND_API_KEY = originalApiKey;

    if (originalIssuer === undefined) delete process.env.TRANSCEND_OAUTH_ISSUER;
    else process.env.TRANSCEND_OAUTH_ISSUER = originalIssuer;

    if (originalClientId === undefined) delete process.env.TRANSCEND_OAUTH_CLIENT_ID;
    else process.env.TRANSCEND_OAUTH_CLIENT_ID = originalClientId;

    if (originalClientSecret === undefined) delete process.env.TRANSCEND_OAUTH_CLIENT_SECRET;
    else process.env.TRANSCEND_OAUTH_CLIENT_SECRET = originalClientSecret;

    if (originalRedirectPort === undefined) delete process.env.TRANSCEND_OAUTH_REDIRECT_PORT;
    else process.env.TRANSCEND_OAUTH_REDIRECT_PORT = originalRedirectPort;

    if (originalCredentialStore === undefined) delete process.env.TRANSCEND_MCP_CREDENTIAL_STORE;
    else process.env.TRANSCEND_MCP_CREDENTIAL_STORE = originalCredentialStore;

    if (originalExperimental === undefined) delete process.env[TRANSCEND_MCP_EXPERIMENTAL_ENV];
    else process.env[TRANSCEND_MCP_EXPERIMENTAL_ENV] = originalExperimental;
  });

  it('no-ops when OAuth mode is disabled', async () => {
    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin');
    await ensureLazyOAuthAuth(logger);
    expect(startSpy).not.toHaveBeenCalled();
  });

  it('refreshes expired tokens without opening the browser', async () => {
    enableLazyOAuthTestEnv();
    const now = 1_700_000_000_000;
    const expired = storedTokensFromTokenResponse({
      response: {
        access_token: 'expired-access',
        refresh_token: 'refresh-token',
        expires_in: 60,
      },
      issuer: 'https://yo.com:4001',
      clientId: 'client-abc',
      nowMs: now,
    });
    tokenManager.setActiveStoredOAuthTokens(expired);

    vi.spyOn(metadata, 'fetchAuthorizationServerMetadata').mockResolvedValue({
      issuer: 'https://yo.com:4001',
      authorizationEndpoint: 'https://yo.com:4001/oauth/authorize',
      tokenEndpoint: 'https://yo.com:4001/oauth/token',
      codeChallengeMethodsSupported: ['S256'],
    });
    vi.spyOn(tokenRefresh, 'refreshOAuthTokens').mockResolvedValue(
      storedTokensFromTokenResponse({
        response: {
          access_token: 'refreshed-access',
          refresh_token: 'refresh-token',
          expires_in: 3600,
        },
        issuer: 'https://yo.com:4001',
        clientId: 'client-abc',
        nowMs: expired.expiresAt + 1,
      }),
    );

    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin');
    await ensureLazyOAuthAuth(logger);

    expect(startSpy).not.toHaveBeenCalled();
    expect(isLazyOAuthSessionReady()).toBe(true);
    expect(getLazyOAuthCredentials()).toMatchObject({
      type: 'oauthToken',
      accessToken: 'refreshed-access',
    });
  });

  it('uses cached tokens without opening the browser', async () => {
    enableLazyOAuthTestEnv();
    const now = Date.now();
    tokenManager.setActiveStoredOAuthTokens(
      storedTokensFromTokenResponse({
        response: {
          access_token: 'cached-access',
          refresh_token: 'cached-refresh',
          expires_in: 3600,
        },
        issuer: 'https://yo.com:4001',
        clientId: 'client-abc',
        nowMs: now,
      }),
    );

    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin');
    await ensureLazyOAuthAuth(logger);

    expect(startSpy).not.toHaveBeenCalled();
    expect(isLazyOAuthSessionReady()).toBe(true);
    expect(getLazyOAuthCredentials()).toMatchObject({
      type: 'oauthToken',
      accessToken: 'cached-access',
      refreshToken: 'cached-refresh',
    });
  });

  it('runs OAuth login once, exchanges tokens, and marks the session ready', async () => {
    enableLazyOAuthTestEnv();

    const waitForCallback = vi.fn().mockResolvedValue({ code: 'abc', state: 'xyz' });
    const close = vi.fn().mockResolvedValue(undefined);
    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin').mockResolvedValue({
      authorizationUrl: TEST_AUTHORIZATION_URL,
      redirectUri: 'http://127.0.0.1:1/callback',
      clientId: 'client-abc',
      codeVerifier: 'verifier',
      waitForCallback,
      close,
    });
    vi.spyOn(metadata, 'fetchAuthorizationServerMetadata').mockResolvedValue({
      issuer: 'https://yo.com:4001',
      authorizationEndpoint: 'https://yo.com:4001/oauth/authorize',
      tokenEndpoint: 'https://yo.com:4001/oauth/token',
      codeChallengeMethodsSupported: ['S256'],
    });
    vi.spyOn(tokenExchange, 'exchangeAuthorizationCode').mockResolvedValue(
      storedTokensFromTokenResponse({
        response: {
          access_token: 'new-access',
          refresh_token: 'new-refresh',
          expires_in: 3600,
        },
        issuer: 'https://yo.com:4001',
        clientId: 'client-abc',
      }),
    );

    await ensureLazyOAuthAuth(logger);
    expect(isLazyOAuthSessionReady()).toBe(true);
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(getStoredAuthorizationGrant()).toEqual({
      code: 'abc',
      state: 'xyz',
      codeVerifier: 'verifier',
      redirectUri: 'http://127.0.0.1:1/callback',
      clientId: 'client-abc',
    });
    expect(getLazyOAuthCredentials()).toMatchObject({
      type: 'oauthToken',
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });

    await ensureLazyOAuthAuth(logger);
    expect(startSpy).toHaveBeenCalledTimes(1);
  });

  it('surfaces OAuth callback timeouts as non-retryable AUTH_ERROR tool errors', async () => {
    enableLazyOAuthTestEnv();
    mockAuthorizationMetadataAndExchange();

    vi.spyOn(oauthFlow, 'startOAuthLogin').mockRejectedValue(new Error('OAuth callback timed out'));

    await expect(ensureLazyOAuthAuth(logger)).rejects.toMatchObject({
      name: 'ToolError',
      code: McpToolErrorCode.AuthError,
      message: OAUTH_CALLBACK_TIMEOUT_AGENT_MESSAGE,
      retryable: false,
    } satisfies Partial<ToolError>);
    expect(isLazyOAuthSessionReady()).toBe(false);
    expect(getStoredAuthorizationGrant()).toBeNull();
    expect(getLazyOAuthCredentials()).toBeNull();
  });

  it('surfaces OAuth consent denial as non-retryable AUTH_ERROR tool errors', async () => {
    enableLazyOAuthTestEnv();
    mockAuthorizationMetadataAndExchange();

    vi.spyOn(oauthFlow, 'startOAuthLogin').mockRejectedValue(
      new Error('OAuth authorization failed: access_denied — User denied'),
    );

    await expect(ensureLazyOAuthAuth(logger)).rejects.toMatchObject({
      name: 'ToolError',
      code: McpToolErrorCode.AuthError,
      message: OAUTH_CALLBACK_DENIED_AGENT_MESSAGE,
      retryable: false,
    } satisfies Partial<ToolError>);
    expect(isLazyOAuthSessionReady()).toBe(false);
    expect(getStoredAuthorizationGrant()).toBeNull();
    expect(getLazyOAuthCredentials()).toBeNull();
  });

  it('surfaces non-timeout OAuth failures as non-retryable AUTH_ERROR tool errors', async () => {
    enableLazyOAuthTestEnv();
    mockAuthorizationMetadataAndExchange();

    vi.spyOn(oauthFlow, 'startOAuthLogin').mockRejectedValue(
      new Error('OAuth authorization failed'),
    );

    await expect(ensureLazyOAuthAuth(logger)).rejects.toMatchObject({
      name: 'ToolError',
      code: McpToolErrorCode.AuthError,
      message: 'OAuth authorization failed',
      retryable: false,
    } satisfies Partial<ToolError>);
  });

  it('deduplicates concurrent login attempts', async () => {
    enableLazyOAuthTestEnv();

    let resolveCallback: (() => void) | undefined;
    const waitForCallback = vi.fn(
      () =>
        new Promise<{ code: string; state: string }>((resolve) => {
          resolveCallback = () => resolve({ code: 'abc', state: 'xyz' });
        }),
    );
    const close = vi.fn().mockResolvedValue(undefined);
    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin').mockResolvedValue({
      authorizationUrl: TEST_AUTHORIZATION_URL,
      redirectUri: 'http://127.0.0.1:1/callback',
      clientId: 'client-abc',
      codeVerifier: 'verifier',
      waitForCallback,
      close,
    });
    vi.spyOn(metadata, 'fetchAuthorizationServerMetadata').mockResolvedValue({
      issuer: 'https://yo.com:4001',
      authorizationEndpoint: 'https://yo.com:4001/oauth/authorize',
      tokenEndpoint: 'https://yo.com:4001/oauth/token',
      codeChallengeMethodsSupported: ['S256'],
    });
    vi.spyOn(tokenExchange, 'exchangeAuthorizationCode').mockResolvedValue(
      storedTokensFromTokenResponse({
        response: { access_token: 'access', expires_in: 3600 },
        issuer: 'https://yo.com:4001',
        clientId: 'client-abc',
      }),
    );

    const first = ensureLazyOAuthAuth(logger);
    const second = ensureLazyOAuthAuth(logger);
    await vi.waitFor(() => expect(resolveCallback).toBeDefined());
    resolveCallback!();
    await Promise.all([first, second]);

    expect(startSpy).toHaveBeenCalledTimes(1);
  });
});

describe('createLazyOAuth click-to-sign-in', () => {
  const logger = new SimpleLogger();
  const client: tokenManager.OAuthClientCredentials = {
    issuer: 'https://yo.com:4001',
    clientId: 'client-abc',
    clientSecret: 'secret',
    scopes: ['ViewRequests', 'offline_access'],
  };
  const TEST_AUTHORIZATION_URL =
    'https://yo.com:4001/oauth/authorize?client_id=client-abc&response_type=code';

  function sessionWithUrlElicitation(): McpSession {
    return {
      client: {
        capabilities: new Set([McpClientCapability.ElicitationUrl]),
        host: 'cursor',
      },
      server: { elicitInput: vi.fn() } as McpSession['server'],
    };
  }

  function createPromptLazyOAuth(
    overrides: Partial<Parameters<typeof createLazyOAuth>[0]> = {},
  ): ReturnType<typeof createLazyOAuth> {
    const store = createMemoryCredentialStore();
    return createLazyOAuth({
      tokenManager: tokenManager.createOAuthTokenManager({ store }),
      resolveClient: () => client,
      ...overrides,
    });
  }

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env[TRANSCEND_MCP_EXPERIMENTAL_ENV] = '1';
    mockAuthorizationMetadataAndExchange();
  });

  function mockAuthorizationMetadataAndExchange(): void {
    vi.spyOn(metadata, 'fetchAuthorizationServerMetadata').mockResolvedValue({
      issuer: client.issuer,
      authorizationEndpoint: `${client.issuer}/oauth/authorize`,
      tokenEndpoint: `${client.issuer}/oauth/token`,
      codeChallengeMethodsSupported: ['S256'],
    });
    vi.spyOn(tokenExchange, 'exchangeAuthorizationCode').mockResolvedValue(
      storedTokensFromTokenResponse({
        response: { access_token: 'access', expires_in: 3600 },
        issuer: client.issuer,
        clientId: client.clientId,
      }),
    );
  }

  it('rejects sign-in when the user declines the host prompt', async () => {
    const lazyOAuth = createPromptLazyOAuth({
      elicit: vi.fn().mockResolvedValue({ action: 'decline' }),
    });

    await expect(lazyOAuth.ensureAuth(logger)).rejects.toMatchObject({
      message: OAUTH_SIGN_IN_DECLINED_AGENT_MESSAGE,
    } satisfies Partial<ToolError>);
  });

  it('keeps a declined answer on cooldown without starting a new login', async () => {
    let nowMs = 1_700_000_000_000;
    const elicit = vi.fn().mockResolvedValue({ action: 'decline' });
    const lazyOAuth = createPromptLazyOAuth({
      elicit,
      now: () => nowMs,
    });
    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin');

    await expect(lazyOAuth.ensureAuth(logger)).rejects.toMatchObject({
      message: OAUTH_SIGN_IN_DECLINED_AGENT_MESSAGE,
    });
    expect(startSpy).not.toHaveBeenCalled();

    await expect(lazyOAuth.ensureAuth(logger)).rejects.toMatchObject({
      message: OAUTH_SIGN_IN_DECLINED_AGENT_MESSAGE,
    });
    expect(elicit).toHaveBeenCalledTimes(1);

    nowMs += OAUTH_SIGN_IN_DECLINE_COOLDOWN_MS + 1;
    await expect(lazyOAuth.ensureAuth(logger)).rejects.toMatchObject({
      message: OAUTH_SIGN_IN_DECLINED_AGENT_MESSAGE,
    });
    expect(elicit).toHaveBeenCalledTimes(2);
  });

  it('returns a sign-in link when the host cannot ask', async () => {
    vi.spyOn(oauthFlow, 'startOAuthLogin').mockResolvedValue({
      authorizationUrl: TEST_AUTHORIZATION_URL,
      redirectUri: 'http://127.0.0.1:1/callback',
      clientId: client.clientId,
      codeVerifier: 'verifier',
      waitForCallback: vi.fn(),
      close: vi.fn().mockResolvedValue(undefined),
    });
    const lazyOAuth = createPromptLazyOAuth({
      elicit: vi.fn().mockResolvedValue(undefined),
    });

    await expect(lazyOAuth.ensureAuth(logger)).rejects.toMatchObject({
      message: formatOAuthSignInLinkMessage(TEST_AUTHORIZATION_URL),
    } satisfies Partial<ToolError>);
  });

  it('starts login when URL-mode elicitation accepts', async () => {
    const waitForCallback = vi.fn().mockResolvedValue({ code: 'abc', state: 'xyz' });
    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin').mockResolvedValue({
      authorizationUrl: TEST_AUTHORIZATION_URL,
      redirectUri: 'http://127.0.0.1:1/callback',
      clientId: client.clientId,
      codeVerifier: 'verifier',
      waitForCallback,
      close: vi.fn().mockResolvedValue(undefined),
    });
    const lazyOAuth = createPromptLazyOAuth({
      elicit: vi.fn().mockResolvedValue(undefined),
      elicitUrl: vi.fn().mockResolvedValue({ action: 'accept' }),
    });

    await mcpSessionContext.run(sessionWithUrlElicitation(), async () => {
      await lazyOAuth.ensureAuth(logger);
    });

    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(lazyOAuth.isSessionReady()).toBe(true);
  });

  it('rejects when URL-mode elicitation declines', async () => {
    let nowMs = 1_700_000_000_000;
    vi.spyOn(oauthFlow, 'startOAuthLogin').mockResolvedValue({
      authorizationUrl: TEST_AUTHORIZATION_URL,
      redirectUri: 'http://127.0.0.1:1/callback',
      clientId: client.clientId,
      codeVerifier: 'verifier',
      waitForCallback: vi.fn(),
      close: vi.fn().mockResolvedValue(undefined),
    });
    const lazyOAuth = createPromptLazyOAuth({
      elicit: vi.fn().mockResolvedValue(undefined),
      elicitUrl: vi.fn(async () => {
        nowMs += 300;
        return { action: 'decline' };
      }),
      now: () => nowMs,
    });

    await mcpSessionContext.run(sessionWithUrlElicitation(), async () => {
      await expect(lazyOAuth.ensureAuth(logger)).rejects.toMatchObject({
        message: OAUTH_SIGN_IN_DECLINED_AGENT_MESSAGE,
      } satisfies Partial<ToolError>);
    });
  });

  it('stops waiting when the caller abandons a shared sign-in prompt', async () => {
    let resolveElicit: (() => void) | undefined;
    const elicit = vi.fn(
      () =>
        new Promise<{ action: 'accept' }>((resolve) => {
          resolveElicit = () => resolve({ action: 'accept' });
        }),
    );
    const lazyOAuth = createPromptLazyOAuth({ elicit });
    vi.spyOn(oauthFlow, 'startOAuthLogin').mockResolvedValue({
      authorizationUrl: TEST_AUTHORIZATION_URL,
      redirectUri: 'http://127.0.0.1:1/callback',
      clientId: client.clientId,
      codeVerifier: 'verifier',
      waitForCallback: vi.fn().mockResolvedValue({ code: 'abc', state: 'xyz' }),
      close: vi.fn().mockResolvedValue(undefined),
    });

    const first = lazyOAuth.ensureAuth(logger);
    await vi.waitFor(() => expect(resolveElicit).toBeDefined());

    const controller = new AbortController();
    const session: McpSession = {
      client: { capabilities: new Set(), host: 'cursor' },
      server: { elicitInput: vi.fn() } as McpSession['server'],
      request: { id: 2, signal: controller.signal },
    };

    await mcpSessionContext.run(session, async () => {
      const second = lazyOAuth.ensureAuth(logger);
      controller.abort();
      await expect(second).rejects.toBeInstanceOf(SignInAbandonedError);
    });

    resolveElicit!();
    await first;
  });
});

describe('createLazyOAuth', () => {
  const logger = new SimpleLogger();
  const client: tokenManager.OAuthClientCredentials = {
    issuer: 'https://issuer.example',
    clientId: 'client-abc',
    clientSecret: 'secret',
    scopes: ['ViewRequests', 'offline_access'],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env[TRANSCEND_MCP_EXPERIMENTAL_ENV] = '1';
    vi.spyOn(requestSignInModule, 'requestSignIn').mockResolvedValue(
      requestSignInModule.SignInAnswer.Accepted,
    );
    vi.spyOn(logger, 'info').mockImplementation(() => undefined);
    vi.spyOn(logger, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves the login after sign-in, so a restarted process needs no browser', async () => {
    const server = createFakeAuthorizationServer(client);
    const store = createMemoryCredentialStore();
    const startProcess = (): ReturnType<typeof createLazyOAuth> =>
      createLazyOAuth({
        tokenManager: tokenManager.createOAuthTokenManager({ store, fetch: server.fetch }),
        resolveClient: () => client,
      });
    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin').mockResolvedValue({
      authorizationUrl: `${client.issuer}/oauth/authorize`,
      redirectUri: 'http://127.0.0.1:1/callback',
      clientId: client.clientId,
      codeVerifier: 'verifier',
      waitForCallback: async () => ({ code: 'abc', state: 'xyz' }),
      close: async () => undefined,
    });
    vi.spyOn(metadata, 'fetchAuthorizationServerMetadata').mockResolvedValue({
      issuer: client.issuer,
      authorizationEndpoint: `${client.issuer}/oauth/authorize`,
      tokenEndpoint: `${client.issuer}/oauth/token`,
      codeChallengeMethodsSupported: ['S256'],
    });
    vi.spyOn(tokenExchange, 'exchangeAuthorizationCode').mockResolvedValue(
      server.signIn(Date.now()),
    );

    await startProcess().ensureAuth(logger);
    expect(startSpy).toHaveBeenCalledTimes(1);

    const restarted = startProcess();
    await restarted.ensureAuth(logger);

    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(restarted.isSessionReady()).toBe(true);
    expect(restarted.getCredentials()).toMatchObject({ accessToken: 'access-1' });
  });

  it('does not start a sign-in when a refresh fails for a passing reason', async () => {
    const server = createFakeAuthorizationServer(client);
    const store = createMemoryCredentialStore();
    let nowMs = Date.now();
    const manager = tokenManager.createOAuthTokenManager({
      store,
      now: () => nowMs,
      fetch: server.fetch,
    });
    await manager.saveTokens(client, server.signIn(nowMs), logger);
    nowMs += 3_600_000;
    server.failNextRefresh(() => new Response('', { status: 503 }));
    const startSpy = vi.spyOn(oauthFlow, 'startOAuthLogin');

    const lazyOAuth = createLazyOAuth({ tokenManager: manager, resolveClient: () => client });

    await expect(lazyOAuth.ensureAuth(logger)).rejects.toMatchObject({
      code: McpToolErrorCode.ApiError,
      retryable: true,
    } satisfies Partial<ToolError>);
    expect(startSpy).not.toHaveBeenCalled();

    await lazyOAuth.ensureAuth(logger);
    expect(lazyOAuth.getCredentials()).toMatchObject({ accessToken: 'access-2' });
    expect(startSpy).not.toHaveBeenCalled();
  });
});
