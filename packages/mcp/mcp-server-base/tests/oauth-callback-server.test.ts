import { once } from 'node:events';
import { connect } from 'node:net';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { startCallbackServer } from '../src/oauth/callback-server.js';
import { generateOAuthState } from '../src/oauth/pkce.js';
import { getAvailablePort } from './helpers/get-available-port.test.js';

/**
 * Opens a connection and sends all but the final blank line of a GET request, so the server
 * counts it as in flight (and does not drop it as idle) until `finish` is called.
 */
async function startPartialRequest(url: URL): Promise<{
  /** Completes the request and resolves with the raw HTTP response */
  finish: () => Promise<string>;
  /** Tears down the socket */
  destroy: () => void;
}> {
  const socket = connect({ host: url.hostname, port: Number(url.port) });
  await once(socket, 'connect');
  await new Promise<void>((resolve, reject) => {
    socket.write(
      `GET ${url.pathname}${url.search} HTTP/1.1\r\nHost: ${url.host}\r\nConnection: close\r\n`,
      (err) => (err ? reject(err) : resolve()),
    );
  });

  return {
    finish: async () => {
      const chunks: Buffer[] = [];
      socket.on('data', (chunk: Buffer) => chunks.push(chunk));
      const closed = once(socket, 'close');
      socket.write('\r\n');
      await closed;
      return Buffer.concat(chunks).toString('utf8');
    },
    destroy: () => {
      socket.destroy();
    },
  };
}

describe('startCallbackServer', () => {
  const originalRedirectPort = process.env.TRANSCEND_OAUTH_REDIRECT_PORT;
  const originalRedirectHost = process.env.TRANSCEND_OAUTH_REDIRECT_HOST;
  beforeEach(async () => {
    process.env.TRANSCEND_OAUTH_REDIRECT_PORT = String(await getAvailablePort());
    delete process.env.TRANSCEND_OAUTH_REDIRECT_HOST;
  });

  afterEach(() => {
    if (originalRedirectPort === undefined) delete process.env.TRANSCEND_OAUTH_REDIRECT_PORT;
    else process.env.TRANSCEND_OAUTH_REDIRECT_PORT = originalRedirectPort;

    if (originalRedirectHost === undefined) delete process.env.TRANSCEND_OAUTH_REDIRECT_HOST;
    else process.env.TRANSCEND_OAUTH_REDIRECT_HOST = originalRedirectHost;
  });
  it('accepts a valid callback and returns the authorization code', async () => {
    const state = generateOAuthState();
    const handle = await startCallbackServer({ expectedState: state, timeoutMs: 5000 });

    try {
      const response = await fetch(
        `${handle.redirectUri}?code=auth-code-123&state=${encodeURIComponent(state)}`,
      );
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('successfully authenticated');

      const result = await handle.waitForCallback();
      expect(result.code).toBe('auth-code-123');
      expect(result.state).toBe(state);
    } finally {
      await handle.close();
    }
  });

  it('auto-closes after a successful callback', async () => {
    const state = generateOAuthState();
    const handle = await startCallbackServer({ expectedState: state, timeoutMs: 5000 });

    try {
      await fetch(`${handle.redirectUri}?code=auth-code-123&state=${encodeURIComponent(state)}`);
      await handle.waitForCallback();
      await handle.close();

      await expect(
        fetch(`${handle.redirectUri}?code=ignored&state=${encodeURIComponent(state)}`),
      ).rejects.toThrow();
    } finally {
      await handle.close().catch(() => undefined);
    }
  });

  it('serves success HTML for duplicate callbacks after settlement', async () => {
    const state = generateOAuthState();
    const handle = await startCallbackServer({ expectedState: state, timeoutMs: 5000 });
    const callbackUrl = new URL(
      `${handle.redirectUri}?code=auth-code-123&state=${encodeURIComponent(state)}`,
    );
    const duplicate = await startPartialRequest(callbackUrl);

    try {
      await fetch(new URL('/other', callbackUrl));
      const first = await fetch(callbackUrl);
      expect(first.status).toBe(200);

      const duplicateResponse = await duplicate.finish();
      expect(duplicateResponse).toContain('200 OK');
      expect(duplicateResponse).toContain('successfully authenticated');

      const result = await handle.waitForCallback();
      expect(result.code).toBe('auth-code-123');
    } finally {
      duplicate.destroy();
      await handle.close();
    }
  });

  it('rejects callbacks with a state mismatch', async () => {
    const handle = await startCallbackServer({
      expectedState: 'expected-state',
      timeoutMs: 5000,
    });

    try {
      const assertion = expect(handle.waitForCallback()).rejects.toThrow(/state mismatch/i);
      const response = await fetch(`${handle.redirectUri}?code=auth-code-123&state=wrong-state`);
      expect(response.status).toBe(400);
      await assertion;
    } finally {
      await handle.close();
    }
  });

  it('rejects OAuth error query parameters from the authorization server', async () => {
    const state = generateOAuthState();
    const handle = await startCallbackServer({ expectedState: state, timeoutMs: 5000 });

    try {
      const assertion = expect(handle.waitForCallback()).rejects.toThrow(/access_denied/i);
      const response = await fetch(
        `${handle.redirectUri}?error=access_denied&error_description=User%20denied&state=${encodeURIComponent(state)}`,
      );
      expect(response.status).toBe(400);
      await assertion;
    } finally {
      await handle.close();
    }
  });

  it('rejects callbacks missing an authorization code', async () => {
    const state = generateOAuthState();
    const handle = await startCallbackServer({ expectedState: state, timeoutMs: 5000 });

    try {
      const assertion = expect(handle.waitForCallback()).rejects.toThrow(
        /missing authorization code/i,
      );
      const response = await fetch(`${handle.redirectUri}?state=${encodeURIComponent(state)}`);
      expect(response.status).toBe(400);
      await assertion;
    } finally {
      await handle.close();
    }
  });

  it('returns 405 for non-GET requests', async () => {
    const handle = await startCallbackServer({
      expectedState: 'expected-state',
      timeoutMs: 5000,
    });

    try {
      const response = await fetch(handle.redirectUri, { method: 'POST' });
      expect(response.status).toBe(405);
    } finally {
      await handle.close();
    }
  });

  it('accepts callbacks on the configured IPv6 loopback host', async () => {
    process.env.TRANSCEND_OAUTH_REDIRECT_HOST = '::1';
    const state = generateOAuthState();
    const handle = await startCallbackServer({ expectedState: state, timeoutMs: 5000 });

    try {
      expect(handle.redirectUri).toMatch(/^http:\/\/\[::1\]:\d+\/callback$/);

      const response = await fetch(
        `${handle.redirectUri}?code=auth-code-123&state=${encodeURIComponent(state)}`,
      );
      expect(response.status).toBe(200);

      const result = await handle.waitForCallback();
      expect(result.code).toBe('auth-code-123');
    } finally {
      await handle.close();
    }
  });

  it.each(['/other', '/callback-evil', '/callback/'])(
    'returns 404 for non-callback path %s',
    async (path) => {
      const handle = await startCallbackServer({
        expectedState: 'expected-state',
        timeoutMs: 5000,
      });

      try {
        const response = await fetch(new URL(path, handle.redirectUri));
        expect(response.status).toBe(404);
      } finally {
        await handle.close();
      }
    },
  );
});
